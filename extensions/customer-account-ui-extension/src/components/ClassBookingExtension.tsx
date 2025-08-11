import React, { useState, useEffect } from 'react';
import { 
  Button, 
  TextBlock, 
  BlockStack, 
  InlineStack, 
  Badge, 
  Divider,
  Icon,
  Select,
  View,
  Spinner,
  Grid,
  Page,
  Card
} from '@shopify/ui-extensions-react/customer-account';
import ApiService from '../services/api';

// Type definitions
interface ShopifyCustomer {
  id: string;
  email: string;
  firstName?: string;
  lastName?: string;
}

interface I18n {
  [key: string]: string;
}

interface Notification {
  message: string;
  type: 'success' | 'error' | 'warning';
}

// Custom icon components using Shopify's Icon component - using valid icons and emoji fallbacks
const CalendarIcon = () => <Icon source="calendar" />;
const ClockIcon = () => <Icon source="clock" />;
const UsersIcon = () => <TextBlock>👥</TextBlock>;
const CreditCardIcon = () => <Icon source="creditCard" />;
const AlertCircleIcon = () => <TextBlock>⚠️</TextBlock>;
const CheckCircleIcon = () => <TextBlock>✅</TextBlock>;
const InfoIcon = () => <TextBlock>ℹ️</TextBlock>;
const MapPinIcon = () => <TextBlock>📍</TextBlock>;
const UserIcon = () => <TextBlock>👤</TextBlock>;
const ZapIcon = () => <TextBlock>⚡</TextBlock>;

interface ClassBookingExtensionProps {
  customer: ShopifyCustomer;
  i18n: I18n;
}

const ClassBookingExtension: React.FC<ClassBookingExtensionProps> = ({ customer, i18n }) => {
  const [activeTab, setActiveTab] = useState<'sessions' | 'bookings' | 'plans' | 'transactions' | 'availability'>('sessions');
  const [userPlans, setUserPlans] = useState<any[]>([]);
  const [sessions, setSessions] = useState<any[]>([]);
  const [bookings, setBookings] = useState<any[]>([]);
  const [creditTransactions, setCreditTransactions] = useState<any[]>([]);
  const [classTypes, setClassTypes] = useState<any[]>([]);
  const [rooms, setRooms] = useState<any[]>([]);
  const [sessionAvailability, setSessionAvailability] = useState<any[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [selectedSession, setSelectedSession] = useState<any>(null);
  const [selectedPlan, setSelectedPlan] = useState<string>('');
  const [bookingInProgress, setBookingInProgress] = useState<boolean>(false);
  const [validationResult, setValidationResult] = useState<any>(null);
  const [notification, setNotification] = useState<Notification | null>(null);
  const [filterType, setFilterType] = useState<'all' | 'today' | 'upcoming' | 'past'>('upcoming');
  const [selectedClassType, setSelectedClassType] = useState<string>('all');
  const [selectedRoom, setSelectedRoom] = useState<string>('all');
  const [apiService] = useState<ApiService>(new ApiService());

  useEffect(() => {
    initializeData();
  }, []);

  const initializeData = async (): Promise<void> => {
    setLoading(true);
    try {
      // Initialize user and student data
      const initSuccess = await apiService.initialize(customer);
      
      if (!initSuccess) {
        throw new Error('Failed to initialize API service');
      }

      // Test integration (webhook server connectivity)
      const integrationTest = await apiService.testIntegration();
      console.log('🔗 Integration Test Results:', integrationTest);
      
      if (integrationTest.webhookServer) {
        showNotification('✅ Webhook server connected successfully', 'success');
      } else {
        showNotification('⚠️ Webhook server connection failed - orders may not sync', 'warning');
      }
      
      // Load all data in parallel
      const [plans, sessionsData, bookingsData, transactionsData, typesData, roomsData, availabilityData] = await Promise.all([
        apiService.getUserPlans(),
        apiService.getSessions(),
        apiService.getBookings(),
        apiService.getCreditTransactions(),
        apiService.getClassTypes(),
        apiService.getRooms(),
        apiService.getSessionAvailability()
      ]);

      setUserPlans(plans);
      setSessions(sessionsData);
      setBookings(bookingsData);
      setCreditTransactions(transactionsData);
      setClassTypes(typesData);
      setRooms(roomsData);
      setSessionAvailability(availabilityData);
    } catch (error) {
      console.error('Error loading data:', error);
      showNotification('Error loading data. Please try again.', 'error');
    } finally {
      setLoading(false);
    }
  };

  const refreshData = async (): Promise<void> => {
    setLoading(true);
    try {
      // Load all data in parallel
      const [plans, sessionsData, bookingsData, transactionsData, typesData, roomsData, availabilityData] = await Promise.all([
        apiService.getUserPlans(),
        apiService.getSessions(),
        apiService.getBookings(),
        apiService.getCreditTransactions(),
        apiService.getClassTypes(),
        apiService.getRooms(),
        apiService.getSessionAvailability()
      ]);

      setUserPlans(plans);
      setSessions(sessionsData);
      setBookings(bookingsData);
      setCreditTransactions(transactionsData);
      setClassTypes(typesData);
      setRooms(roomsData);
      setSessionAvailability(availabilityData);
      
      showNotification('Data refreshed successfully!', 'success');
    } catch (error) {
      console.error('Error refreshing data:', error);
      showNotification('Error refreshing data. Please try again.', 'error');
    } finally {
      setLoading(false);
    }
  };

  const showNotification = (message: string, type: 'success' | 'error' | 'warning' = 'success'): void => {
    setNotification({ message, type });
    setTimeout(() => setNotification(null), 5000);
  };

  // Validate booking before attempting
  const validateBooking = async (sessionId: string, studentPlanId: string): Promise<boolean> => {
    try {
      const validation = await apiService.validateBooking(sessionId, studentPlanId);
      setValidationResult(validation);
      
      if (!validation.valid) {
        showNotification(validation.error, 'error');
        return false;
      }
      
      return true;
    } catch (error) {
      console.error('Error validating booking:', error);
      showNotification('Error validating booking. Please try again.', 'error');
      return false;
    }
  };

  const bookSession = async (): Promise<void> => {
    if (!selectedSession || !selectedPlan) {
      showNotification('Please select a session and plan', 'warning');
      return;
    }

    setBookingInProgress(true);
    
    try {
      // Validate booking first
      const isValid = await validateBooking(selectedSession.id, selectedPlan);
      if (!isValid) {
        setBookingInProgress(false);
        return;
      }

      // Proceed with booking
      await apiService.bookSession(selectedSession.id, selectedPlan);
      showNotification('Session booked successfully! 🎉', 'success');
      
      // Refresh data
      const [plans, sessions, bookings, transactions, availability] = await Promise.all([
        apiService.getUserPlans(),
        apiService.getSessions(),
        apiService.getBookings(),
        apiService.getCreditTransactions(),
        apiService.getSessionAvailability()
      ]);
      setUserPlans(plans);
      setSessions(sessions);
      setBookings(bookings);
      setCreditTransactions(transactions);
      setSessionAvailability(availability);
      
      // Reset booking form
      setSelectedSession(null);
      setSelectedPlan('');
      setValidationResult(null);
    } catch (error) {
      console.error('Error booking session:', error);
      showNotification((error as Error).message || 'Error booking session', 'error');
    } finally {
      setBookingInProgress(false);
    }
  };

  const cancelBooking = async (bookingId: string): Promise<void> => {
    try {
      const result = await apiService.cancelBooking(bookingId);
      
      if (result.success) {
        showNotification('Booking cancelled successfully!', 'success');
        
        // Refresh data
        const [plans, sessions, bookings, transactions, availability] = await Promise.all([
          apiService.getUserPlans(),
          apiService.getSessions(),
          apiService.getBookings(),
          apiService.getCreditTransactions(),
          apiService.getSessionAvailability()
        ]);
        setUserPlans(plans);
        setSessions(sessions);
        setBookings(bookings);
        setCreditTransactions(transactions);
        setSessionAvailability(availability);
      }
    } catch (error) {
      console.error('Error cancelling booking:', error);
      showNotification((error as Error).message || 'Error cancelling booking', 'error');
    }
  };

  const formatDate = (dateString: string): string => {
    return new Date(dateString).toLocaleDateString('en-US', {
      weekday: 'short',
      month: 'short',
      day: 'numeric'
    });
  };

  const formatTime = (timeString: string): string => {
    return new Date(`2000-01-01T${timeString}`).toLocaleTimeString('en-US', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true
    });
  };

  const getIntensityBadge = (level: number) => {
    return <Badge>Level {level}</Badge>;
  };

  const getStatusBadge = (status: string) => {
    return <Badge>{status}</Badge>;
  };

  const getAvailabilityBadge = (spotsLeft: number) => {
    if (spotsLeft === 0) {
      return <Badge>Full</Badge>;
    } else if (spotsLeft <= 3) {
      return <Badge>Few spots left</Badge>;
    } else {
      return <Badge>Available</Badge>;
    }
  };

  const canCancelBooking = (booking: any): boolean => {
    if (booking.status !== 'active') return false;
    
    const sessionDateTime = new Date(`${booking.sessions.session_date}T${booking.sessions.session_time}`);
    const cancellationCutoff = new Date(sessionDateTime.getTime() - (2 * 60 * 60 * 1000)); // 2 hours before
    
    return new Date() <= cancellationCutoff;
  };

  const getFilteredSessions = (): any[] => {
    let filtered = sessions;

    // Filter by date
    if (filterType !== 'all') {
      const today = new Date().toISOString().split('T')[0];
      const now = new Date();
      
      filtered = filtered.filter(session => {
        const sessionDate = session.session_date;
        const sessionTime = session.session_time;
        const sessionDateTime = new Date(`${sessionDate}T${sessionTime}`);
        
        switch (filterType) {
          case 'today':
            return sessionDate === today;
          case 'upcoming':
            return sessionDateTime > now;
          case 'past':
            return sessionDateTime < now;
          default:
            return true;
        }
      });
    }

    // Filter by class type
    if (selectedClassType !== 'all') {
      filtered = filtered.filter(session => 
        session.classes.class_types.id === selectedClassType
      );
    }

    // Filter by room
    if (selectedRoom !== 'all') {
      filtered = filtered.filter(session => 
        session.classes.rooms?.id === selectedRoom
      );
    }

    return filtered;
  };

  const getFilteredBookings = (): any[] => {
    if (filterType === 'all') return bookings;
    
    const today = new Date().toISOString().split('T')[0];
    const now = new Date();
    
    return bookings.filter(booking => {
      const sessionDate = booking.sessions.session_date;
      const sessionTime = booking.sessions.session_time;
      const sessionDateTime = new Date(`${sessionDate}T${sessionTime}`);
      
      switch (filterType) {
        case 'today':
          return sessionDate === today;
        case 'upcoming':
          return sessionDateTime > now;
        case 'past':
          return sessionDateTime < now;
        default:
          return true;
      }
    });
  };

  const renderSessionCard = (session: any) => {
    // Find corresponding availability data
    const availability = sessionAvailability.find(avail => 
      avail.session_id === session.id || 
      (avail.session_date === session.session_date && avail.session_time === session.session_time)
    );
    
    const spotsLeft = availability ? (availability.total_spots - availability.booked_spots) : session.spots_left;
    const totalSpots = availability ? availability.total_spots : session.capacity;
    
    return (
      <Card key={session.id}>
        <BlockStack spacing="tight">
          <InlineStack blockAlignment="center">
            <TextBlock emphasis="bold" size="large">{session.classes.name}</TextBlock>
            {getIntensityBadge(session.classes.class_types.intensity_level)}
            {getAvailabilityBadge(spotsLeft)}
          </InlineStack>
          
          <TextBlock appearance="subdued">{session.classes.description}</TextBlock>
          
          <Grid columns={['auto', 'auto']} spacing="tight">
            <InlineStack spacing="tight">
              <CalendarIcon />
              <TextBlock>{formatDate(session.session_date)}</TextBlock>
            </InlineStack>
            
            <InlineStack spacing="tight">
              <ClockIcon />
              <TextBlock>{formatTime(session.session_time)}</TextBlock>
            </InlineStack>
            
            <InlineStack spacing="tight">
              <UserIcon />
              <TextBlock>{session.instructors.users.first_name} {session.instructors.users.last_name}</TextBlock>
            </InlineStack>
            
            <InlineStack spacing="tight">
              <MapPinIcon />
              <TextBlock>{session.classes.rooms?.name || 'TBD'}</TextBlock>
            </InlineStack>
          </Grid>
          
          <InlineStack spacing="tight" blockAlignment="center">
            <UsersIcon />
            <TextBlock>{spotsLeft} of {totalSpots} spots available</TextBlock>
          </InlineStack>
          
          {availability && (
            <TextBlock appearance="subdued" size="small">
              Last updated: {formatDate(availability.updated_at || availability.created_at)}
            </TextBlock>
          )}
          
          {userPlans.length > 0 && spotsLeft > 0 && (
            <Button
              onPress={() => {
                setSelectedSession(session);
                setSelectedPlan(userPlans[0]?.id || ''); // Pre-select first plan
              }}
              kind="primary"
            >
              Book Session
            </Button>
          )}
          
          {spotsLeft === 0 && (
            <Button disabled kind="secondary">
              Fully Booked
            </Button>
          )}

          {userPlans.length === 0 && (
            <TextBlock appearance="subdued" size="small">
              Purchase a plan to book sessions
            </TextBlock>
          )}
        </BlockStack>
      </Card>
    );
  };

  const renderSessionsTab = () => {
    const filteredSessions = getFilteredSessions();
    
    if (loading) {
      return (
        <BlockStack spacing="loose" inlineAlignment="center">
          <Spinner size="large" />
          <TextBlock>Loading sessions...</TextBlock>
        </BlockStack>
      );
    }

    if (filteredSessions.length === 0) {
      return (
        <View>
          <BlockStack spacing="loose" inlineAlignment="center">
            <TextBlock size="large">No sessions available</TextBlock>
            <TextBlock appearance="subdued">Try adjusting your filters or check back later</TextBlock>
          </BlockStack>
        </View>
      );
    }

    return (
      <Grid columns={['fill']} spacing="loose">
        {filteredSessions.map(session => renderSessionCard(session))}
      </Grid>
    );
  };

  const renderBookingCard = (booking: any) => (
    <Card key={booking.id}>
      <BlockStack spacing="tight">
        <InlineStack blockAlignment="center">
          <TextBlock emphasis="bold" size="large">{booking.sessions.classes.name}</TextBlock>
          {getStatusBadge(booking.status)}
        </InlineStack>
        
        <Grid columns={['auto', 'auto']} spacing="tight">
          <InlineStack spacing="tight">
            <CalendarIcon />
            <TextBlock>{formatDate(booking.sessions.session_date)}</TextBlock>
          </InlineStack>
          
          <InlineStack spacing="tight">
            <ClockIcon />
            <TextBlock>{formatTime(booking.sessions.session_time)}</TextBlock>
          </InlineStack>
          
          <InlineStack spacing="tight">
            <UserIcon />
            <TextBlock>{booking.sessions.instructors.users.first_name} {booking.sessions.instructors.users.last_name}</TextBlock>
          </InlineStack>
          
          <InlineStack spacing="tight">
            <CreditCardIcon />
            <TextBlock>Plan: {booking.student_plans.plans.name}</TextBlock>
          </InlineStack>
        </Grid>
        
        {booking.status === 'active' && canCancelBooking(booking) && (
          <Button
            onPress={() => cancelBooking(booking.id)}
            kind="secondary"
          >
            Cancel Booking
          </Button>
        )}

        {booking.status === 'active' && !canCancelBooking(booking) && (
          <TextBlock appearance="subdued" size="small">
            Cannot cancel - less than 2 hours before session
          </TextBlock>
        )}
      </BlockStack>
    </Card>
  );

  const renderBookingsTab = () => {
    const filteredBookings = getFilteredBookings();
    
    if (loading) {
      return (
        <BlockStack spacing="loose" inlineAlignment="center">
          <Spinner size="large" />
          <TextBlock>Loading bookings...</TextBlock>
        </BlockStack>
      );
    }

    if (filteredBookings.length === 0) {
      return (
        <View>
          <BlockStack spacing="loose" inlineAlignment="center">
            <TextBlock size="large">No bookings found</TextBlock>
            <TextBlock appearance="subdued">Book your first session to get started!</TextBlock>
          </BlockStack>
        </View>
      );
    }

    return (
      <Grid columns={['fill']} spacing="loose">
        {filteredBookings.map(booking => renderBookingCard(booking))}
      </Grid>
    );
  };

  const renderPlansTab = () => {
    if (loading) {
      return (
        <BlockStack spacing="loose" inlineAlignment="center">
          <Spinner size="large" />
          <TextBlock>Loading plans...</TextBlock>
        </BlockStack>
      );
    }

    if (userPlans.length === 0) {
      return (
        <View>
          <BlockStack spacing="loose" inlineAlignment="center">
            <TextBlock size="large">No active plans</TextBlock>
            <TextBlock appearance="subdued">Purchase a plan from our store to start booking sessions</TextBlock>
          </BlockStack>
        </View>
      );
    }

    return (
      <Grid columns={['fill']} spacing="loose">
        {userPlans.map(plan => (
          <Card key={plan.id}>
            <BlockStack spacing="tight">
              <TextBlock emphasis="bold" size="large">{plan.plans.name}</TextBlock>
              <TextBlock>{plan.plans.description}</TextBlock>
              
              <InlineStack spacing="tight">
                <CreditCardIcon />
                <TextBlock emphasis="bold">
                  {plan.is_unlimited ? 'Unlimited credits' : `${plan.remaining_credits} credits remaining`}
                </TextBlock>
              </InlineStack>
              
              <TextBlock>Valid until: {formatDate(plan.end_date)}</TextBlock>
              
              <TextBlock appearance="subdued">Purchased: {formatDate(plan.plan_purchases.purchased_at)}</TextBlock>
              
              <Badge>
                {plan.status}
              </Badge>
            </BlockStack>
          </Card>
        ))}
      </Grid>
    );
  };

  const renderTransactionsTab = () => {
    if (loading) {
      return (
        <BlockStack spacing="loose" inlineAlignment="center">
          <Spinner size="large" />
          <TextBlock>Loading transactions...</TextBlock>
        </BlockStack>
      );
    }

    if (creditTransactions.length === 0) {
      return (
        <View>
          <BlockStack spacing="loose" inlineAlignment="center">
            <TextBlock size="large">No transactions found</TextBlock>
            <TextBlock appearance="subdued">Your credit history will appear here</TextBlock>
          </BlockStack>
        </View>
      );
    }

    return (
      <Grid columns={['fill']} spacing="loose">
        {creditTransactions.map(transaction => (
          <Card key={transaction.id}>
            <BlockStack spacing="tight">
              <InlineStack blockAlignment="center">
                <TextBlock emphasis="bold">{transaction.description}</TextBlock>
                <Badge>
                  {transaction.transaction_type === 'debit' ? '-' : '+'}{transaction.amount}
                </Badge>
              </InlineStack>
              
              <TextBlock appearance="subdued">{transaction.reference_type}</TextBlock>
              
              <TextBlock>Balance: {transaction.balance_after} credits</TextBlock>
              
              <TextBlock appearance="subdued">{formatDate(transaction.created_at)}</TextBlock>
            </BlockStack>
          </Card>
        ))}
      </Grid>
    );
  };

  const renderAvailabilityTab = () => {
    if (loading) {
      return (
        <BlockStack spacing="loose" inlineAlignment="center">
          <Spinner size="large" />
          <TextBlock>Loading availability...</TextBlock>
        </BlockStack>
      );
    }

    if (sessionAvailability.length === 0) {
      return (
        <View>
          <BlockStack spacing="loose" inlineAlignment="center">
            <TextBlock size="large">No availability data found</TextBlock>
            <TextBlock appearance="subdued">Session availability information will appear here</TextBlock>
          </BlockStack>
        </View>
      );
    }

    return (
      <Grid columns={['fill']} spacing="loose">
        {sessionAvailability.map(availability => (
          <Card key={availability.id}>
            <BlockStack spacing="tight">
              <InlineStack blockAlignment="center">
                <TextBlock emphasis="bold" size="large">{availability.class_name || 'Class'}</TextBlock>
                <Badge>
                  {availability.total_spots - availability.booked_spots} spots available
                </Badge>
              </InlineStack>
              
              <Grid columns={['auto', 'auto']} spacing="tight">
                <InlineStack spacing="tight">
                  <CalendarIcon />
                  <TextBlock>{formatDate(availability.session_date)}</TextBlock>
                </InlineStack>
                
                <InlineStack spacing="tight">
                  <ClockIcon />
                  <TextBlock>{formatTime(availability.session_time)}</TextBlock>
                </InlineStack>
                
                <InlineStack spacing="tight">
                  <UsersIcon />
                  <TextBlock>{availability.booked_spots} of {availability.total_spots} booked</TextBlock>
                </InlineStack>
                
                <InlineStack spacing="tight">
                  <MapPinIcon />
                  <TextBlock>{availability.room_name || 'TBD'}</TextBlock>
                </InlineStack>
              </Grid>
              
              <TextBlock appearance="subdued">
                Instructor: {availability.instructor_name || 'TBD'}
              </TextBlock>
              
              {availability.total_spots - availability.booked_spots > 0 && (
                <TextBlock emphasis="bold" appearance="success">
                  ✅ Available for booking
                </TextBlock>
              )}
              
              {availability.total_spots - availability.booked_spots === 0 && (
                <TextBlock emphasis="bold" appearance="critical">
                  ❌ Fully booked
                </TextBlock>
              )}
            </BlockStack>
          </Card>
        ))}
      </Grid>
    );
  };

  return (
    <Page title="Fitness Class Booking">
      <BlockStack spacing="loose">
        {/* Notification */}
        {notification && (
          <Card>
            <InlineStack spacing="tight" blockAlignment="center">
              {notification.type === 'error' ? <AlertCircleIcon /> : 
               notification.type === 'warning' ? <InfoIcon /> : <CheckCircleIcon />}
              <TextBlock emphasis="bold">
                {notification.message}
              </TextBlock>
            </InlineStack>
          </Card>
        )}

        {/* Welcome Section */}
        <Card>
          <BlockStack spacing="tight">
            <InlineStack blockAlignment="center">
              <TextBlock emphasis="bold" size="extraLarge">Welcome back, {customer.firstName}!</TextBlock>
              <Button onPress={refreshData} kind="secondary" disabled={loading}>
                {loading ? 'Refreshing...' : 'Refresh'}
              </Button>
            </InlineStack>
            <TextBlock appearance="subdued">Manage your fitness classes and bookings</TextBlock>
            {userPlans.length > 0 && (
              <TextBlock>
                You have {userPlans.reduce((total, plan) => total + (plan.is_unlimited ? 999 : plan.remaining_credits), 0)} credits available
              </TextBlock>
            )}
          </BlockStack>
        </Card>

        {/* Filter Section */}
        <Card>
          <BlockStack spacing="loose">
            <TextBlock emphasis="bold" size="large">Filters</TextBlock>
            
            <Grid columns={['auto', 'auto', 'auto', 'auto']} spacing="tight">
              <Button
                kind={filterType === 'all' ? 'primary' : 'secondary'}
                onPress={() => setFilterType('all')}
              >
                All
              </Button>
              <Button
                kind={filterType === 'today' ? 'primary' : 'secondary'}
                onPress={() => setFilterType('today')}
              >
                Today
              </Button>
              <Button
                kind={filterType === 'upcoming' ? 'primary' : 'secondary'}
                onPress={() => setFilterType('upcoming')}
              >
                Upcoming
              </Button>
              <Button
                kind={filterType === 'past' ? 'primary' : 'secondary'}
                onPress={() => setFilterType('past')}
              >
                Past
              </Button>
            </Grid>

            <Grid columns={['fill', 'fill']} spacing="tight">
              <Select
                label="Class Type"
                value={selectedClassType}
                onChange={setSelectedClassType}
                options={[
                  { label: 'All Types', value: 'all' },
                  ...classTypes.map(type => ({ label: type.name, value: type.id }))
                ]}
              />
              
              <Select
                label="Room"
                value={selectedRoom}
                onChange={setSelectedRoom}
                options={[
                  { label: 'All Rooms', value: 'all' },
                  ...rooms.map(room => ({ label: room.name, value: room.id }))
                ]}
              />
            </Grid>
          </BlockStack>
        </Card>

        {/* Main Content Tabs */}
        <Card>
          <BlockStack spacing="loose">
            <Grid columns={['auto', 'auto', 'auto', 'auto', 'auto']} spacing="tight">
              <Button
                kind={activeTab === 'sessions' ? 'primary' : 'secondary'}
                onPress={() => setActiveTab('sessions')}
              >
                Available Sessions
              </Button>
              <Button
                kind={activeTab === 'bookings' ? 'primary' : 'secondary'}
                onPress={() => setActiveTab('bookings')}
              >
                My Bookings
              </Button>
              <Button
                kind={activeTab === 'plans' ? 'primary' : 'secondary'}
                onPress={() => setActiveTab('plans')}
              >
                My Plans
              </Button>
              <Button
                kind={activeTab === 'transactions' ? 'primary' : 'secondary'}
                onPress={() => setActiveTab('transactions')}
              >
                Credit History
              </Button>
              <Button
                kind={activeTab === 'availability' ? 'primary' : 'secondary'}
                onPress={() => setActiveTab('availability')}
              >
                Availability
              </Button>
            </Grid>

            <Divider />

            {activeTab === 'sessions' && renderSessionsTab()}
            {activeTab === 'bookings' && renderBookingsTab()}
            {activeTab === 'plans' && renderPlansTab()}
            {activeTab === 'transactions' && renderTransactionsTab()}
            {activeTab === 'availability' && renderAvailabilityTab()}
          </BlockStack>
        </Card>

        {/* Enhanced Booking Modal */}
        {selectedSession && (
          <Card>
            <BlockStack spacing="loose">
              <InlineStack blockAlignment="center">
                <TextBlock emphasis="bold" size="large">Book Session</TextBlock>
                <Button onPress={() => {
                  setSelectedSession(null);
                  setSelectedPlan('');
                  setValidationResult(null);
                }} kind="secondary">
                  Close
                </Button>
              </InlineStack>
              
              <Divider />
              
              <TextBlock emphasis="bold" size="large">{selectedSession.classes.name}</TextBlock>
              <TextBlock>{selectedSession.classes.description}</TextBlock>
              
              <Grid columns={['auto', 'auto']} spacing="tight">
                <InlineStack spacing="tight">
                  <CalendarIcon />
                  <TextBlock>{formatDate(selectedSession.session_date)}</TextBlock>
                </InlineStack>
                
                <InlineStack spacing="tight">
                  <ClockIcon />
                  <TextBlock>{formatTime(selectedSession.session_time)}</TextBlock>
                </InlineStack>

                <InlineStack spacing="tight">
                  <UserIcon />
                  <TextBlock>{selectedSession.instructors.users.first_name} {selectedSession.instructors.users.last_name}</TextBlock>
                </InlineStack>

                <InlineStack spacing="tight">
                  <UsersIcon />
                  <TextBlock>{selectedSession.spots_left} spots available</TextBlock>
                </InlineStack>
              </Grid>

              {userPlans.length > 0 ? (
                <BlockStack spacing="tight">
                  <Select
                    label="Select a plan to use:"
                    value={selectedPlan}
                    onChange={setSelectedPlan}
                    options={[
                      { label: 'Choose a plan...', value: '' },
                      ...userPlans.map(plan => ({
                        label: `${plan.plans.name} ${!plan.is_unlimited ? `(${plan.remaining_credits} credits)` : '(Unlimited)'}`,
                        value: plan.id
                      }))
                    ]}
                  />
                  
                  {selectedPlan && (
                    <Button
                      onPress={bookSession}
                      kind="primary"
                      disabled={bookingInProgress}
                    >
                      {bookingInProgress ? 'Booking...' : 'Confirm Booking'}
                    </Button>
                  )}

                  {bookingInProgress && (
                    <BlockStack spacing="tight" inlineAlignment="center">
                      <Spinner size="small" />
                      <TextBlock>Processing your booking...</TextBlock>
                    </BlockStack>
                  )}
                </BlockStack>
              ) : (
                <TextBlock>No active plans available. Please purchase a plan from our store.</TextBlock>
              )}
            </BlockStack>
          </Card>
        )}
      </BlockStack>
    </Page>
  );
};

export default ClassBookingExtension; 