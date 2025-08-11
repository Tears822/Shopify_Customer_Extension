import { createClient, SupabaseClient } from '@supabase/supabase-js';

// Basic type definitions
interface ShopifyCustomer {
  id: string;
  email: string;
  firstName?: string;
  lastName?: string;
}

interface User {
  id: string;
  shopify_customer_id: string;
  email: string;
  first_name: string;
  last_name: string;
  role: string;
  created_at: string;
}

interface Student {
  id: string;
  user_id: string;
  full_name: string;
  birthdate: string;
  phone_number: string | null;
  disclaimer_signed: boolean;
  fitness_level: string;
}

// Create Supabase client - using hardcoded values since process.env is not available in browser
const supabaseUrl = 'https://elhuaujvnnvojvzhdwyf.supabase.co';
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImVsaHVhdWp2bm52b2p2emhkd3lmIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NDc5NDc3ODcsImV4cCI6MjA2MzUyMzc4N30.jEUsEV4XpLKE5jcsnwhx3zix0cLSspDgl2sR3s_Rq44';

const supabase: SupabaseClient = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false
  }
});

// Webhook server URL (adjust if different)
const WEBHOOK_SERVER_URL = 'https://apimailbroker.ddns.net';

// Helper function to test webhook server connectivity
const testWebhookServerConnection = async (): Promise<boolean> => {
  try {
    const response = await fetch(`${WEBHOOK_SERVER_URL}/health`);
    if (response.ok) {
      const data = await response.json();
      console.log('✅ Webhook server is connected:', data);
      return true;
    }
    return false;
  } catch (error) {
    console.error('❌ Webhook server connection failed:', error);
    return false;
  }
};

// Helper functions
const findOrCreateUser = async (shopifyCustomer: ShopifyCustomer): Promise<User> => {
  const { data: existingUser } = await supabase
    .from('users')
    .select('*')
    .eq('shopify_customer_id', shopifyCustomer.id.toString())
    .single();

  if (existingUser) {
    return existingUser;
  }

  const { data: newUser, error } = await supabase
    .from('users')
    .insert({
      shopify_customer_id: shopifyCustomer.id.toString(),
      email: shopifyCustomer.email,
      first_name: shopifyCustomer.firstName || '',
      last_name: shopifyCustomer.lastName || '',
      role: 'user',
      created_at: new Date().toISOString()
    })
    .select()
    .single();

  if (error) {
    console.error('Error creating user:', error);
    throw new Error('Failed to create user');
  }

  return newUser;
};

const findOrCreateStudent = async (user: User): Promise<Student> => {
  const { data: existingStudent } = await supabase
    .from('students')
    .select('*')
    .eq('user_id', user.id)
    .single();

  if (existingStudent) {
    return existingStudent;
  }

  const { data: newStudent, error } = await supabase
    .from('students')
    .insert({
      user_id: user.id,
      full_name: `${user.first_name} ${user.last_name}`.trim(),
      birthdate: '1990-01-01', // Default birthdate - user can update later
      phone_number: null,
      disclaimer_signed: false,
      fitness_level: 'beginner'
    })
    .select()
    .single();

  if (error) {
    console.error('Error creating student:', error);
    throw new Error('Failed to create student profile');
  }

  return newStudent;
};

class ApiService {
  private user: User | null = null;
  private student: Student | null = null;
  private initialized = false;

  constructor() {
    console.log('🏋️ ApiService initialized for fitness booking extension');
  }

  async initialize(shopifyCustomer: ShopifyCustomer): Promise<boolean> {
    try {
      console.log('🔄 Initializing ApiService for customer:', shopifyCustomer.email);
      
      // Test webhook server connection
      await testWebhookServerConnection();
      
      // Find or create user and student
      this.user = await findOrCreateUser(shopifyCustomer);
      this.student = await findOrCreateStudent(this.user);
      
      this.initialized = true;
      console.log('✅ ApiService initialization complete');
      console.log('👤 User:', this.user);
      console.log('🎓 Student:', this.student);
      
      return true;
    } catch (error) {
      console.error('❌ ApiService initialization failed:', error);
      this.initialized = false;
      return false;
    }
  }

  // Test method to verify webhook integration
  async testIntegration(): Promise<any> {
    const webhookHealthy = await testWebhookServerConnection();
    
    return {
      webhookServer: webhookHealthy,
      supabaseConnection: !!this.user && !!this.student,
      initialized: this.initialized,
      user: this.user,
      student: this.student
    };
  }

  async getUserPlans(): Promise<any[]> {
    if (!this.student) throw new Error('Student not initialized');

    const today = new Date().toISOString().split('T')[0];

    const { data, error } = await supabase
      .from('student_plans')
      .select(`
        *,
        plans (*),
        plan_purchases (
          *,
          users (first_name, last_name)
        )
      `)
      .eq('student_id', this.student.id)
      .eq('status', 'active')
      .gte('end_date', today)
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Error fetching user plans:', error);
      throw error;
    }

    return data || [];
  }

  async getSessions(): Promise<any[]> {
    const today = new Date().toISOString().split('T')[0];

    const { data, error } = await supabase
      .from('sessions')
      .select(`
        *,
        classes (
          *,
          class_types (*),
          rooms (*)
        ),
        instructors (
          *,
          users (first_name, last_name)
        )
      `)
      .eq('status', 'scheduled')
      .gte('session_date', today)
      .order('session_date', { ascending: true })
      .order('session_time', { ascending: true });

    if (error) {
      console.error('Error fetching sessions:', error);
      throw error;
    }

    return data || [];
  }

  async getBookings(): Promise<any[]> {
    if (!this.student) throw new Error('Student not initialized');

    const { data, error } = await supabase
      .from('bookings')
      .select(`
        *,
        sessions (
          *,
          classes (
            *,
            class_types (*),
            rooms (*)
          ),
          instructors (
            *,
            users (first_name, last_name)
          )
        ),
        student_plans (
          *,
          plans (*)
        )
      `)
      .eq('student_id', this.student.id)
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Error fetching bookings:', error);
      throw error;
    }

    return data || [];
  }

  async bookSession(sessionId: string, studentPlanId: string): Promise<any> {
    if (!this.student) throw new Error('Student not initialized');

    try {
      // Use the database function to process the booking
      const { data, error } = await supabase.rpc('process_booking', {
        p_student_id: this.student.id,
        p_session_id: sessionId,
        p_student_plan_id: studentPlanId
      });

      if (error) {
        console.error('Error booking session:', error);
        throw new Error(error.message);
      }

      // Check if the booking was successful
      if (!data.success) {
        throw new Error(data.error || 'Booking failed');
      }

      return data;
    } catch (error) {
      console.error('Error in bookSession:', error);
      throw error;
    }
  }

  async cancelBooking(bookingId: string): Promise<{ success: boolean }> {
    if (!this.student) throw new Error('Student not initialized');

    try {
      // Use the database function to cancel the booking
      const { data, error } = await supabase.rpc('cancel_booking', {
        p_booking_id: bookingId,
        p_student_id: this.student.id
      });

      if (error) {
        console.error('Error cancelling booking:', error);
        throw new Error(error.message);
      }

      // Check if the cancellation was successful
      if (!data.success) {
        throw new Error(data.error || 'Cancellation failed');
      }

      return { success: true };
    } catch (error) {
      console.error('Error in cancelBooking:', error);
      throw error;
    }
  }

  async getCreditTransactions(): Promise<any[]> {
    if (!this.student) throw new Error('Student not initialized');

    // First get student plan IDs
    const { data: studentPlans } = await supabase
      .from('student_plans')
      .select('id')
      .eq('student_id', this.student.id);

    if (!studentPlans || studentPlans.length === 0) {
      return [];
    }

    const studentPlanIds = studentPlans.map(plan => plan.id);

    const { data, error } = await supabase
      .from('credit_transactions')
      .select(`
        *,
        student_plans (
          *,
          plans (*)
        )
      `)
      .in('student_plan_id', studentPlanIds)
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Error fetching credit transactions:', error);
      throw error;
    }

    return data || [];
  }

  async getClassTypes(): Promise<any[]> {
    const { data, error } = await supabase
      .from('class_types')
      .select('*')
      .order('name', { ascending: true });

    if (error) {
      console.error('Error fetching class types:', error);
      throw error;
    }

    return data || [];
  }

  async getRooms(): Promise<any[]> {
    const { data, error } = await supabase
      .from('rooms')
      .select('*')
      .eq('is_active', true)
      .order('name', { ascending: true });

    if (error) {
      console.error('Error fetching rooms:', error);
      throw error;
    }

    return data || [];
  }

  // Validation helper - checks if booking is allowed before attempting
  async validateBooking(sessionId: string, studentPlanId: string): Promise<any> {
    if (!this.student) throw new Error('Student not initialized');

    try {
      const { data, error } = await supabase.rpc('validate_booking', {
        p_student_id: this.student.id,
        p_session_id: sessionId,
        p_student_plan_id: studentPlanId
      });

      if (error) {
        console.error('Error validating booking:', error);
        throw new Error(error.message);
      }

      return data;
    } catch (error) {
      console.error('Error in validateBooking:', error);
      throw error;
    }
  }

  // Get session availability with detailed information
  async getSessionAvailability(): Promise<any[]> {
    const { data, error } = await supabase
      .from('session_availability')
      .select('*')
      .gte('session_date', new Date().toISOString().split('T')[0])
      .order('session_date', { ascending: true })
      .order('session_time', { ascending: true });

    if (error) {
      console.error('Error fetching session availability:', error);
      throw error;
    }

    return data || [];
  }
}

export default ApiService; 