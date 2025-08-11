import React, { useState, useEffect } from 'react';
import {
  reactExtension,
  useApi,
  BlockStack,
  TextBlock,
  Card,
  Button,
  Divider,
  InlineStack,
  Badge
} from "@shopify/ui-extensions-react/customer-account";

export default reactExtension(
  "customer-account.order-status.block.render",
  () => <OrderStatusBlock />
);

function OrderStatusBlock() {
  const { order } = useApi<"customer-account.order-status.block.render">();
  const [selectedTimeSlot, setSelectedTimeSlot] = useState<string>('');
  const [selectedClass, setSelectedClass] = useState<string>('');
  const [bookedClasses, setBookedClasses] = useState<string[]>([]);
  const [orderData, setOrderData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    try {
      const unsubscribe = order.subscribe((currentOrder) => {
        if (currentOrder) {
          setOrderData(currentOrder);
        }
        setLoading(false);
      });
      return unsubscribe;
    } catch (error) {
      console.error('Error loading order:', error);
      setLoading(false);
    }
  }, [order]);

  const handleTimeSlotSelect = (slot: string) => {
    setSelectedTimeSlot(slot);
  };

  const handleClassSelect = (classType: string) => {
    setSelectedClass(classType);
  };

  const handleBookClass = () => {
    if (selectedClass && selectedTimeSlot) {
      const booking = `${selectedClass} - ${selectedTimeSlot}`;
      setBookedClasses(prev => [...prev, booking]);
      setSelectedClass('');
      setSelectedTimeSlot('');
    }
  };

  const getOrderInfo = () => {
    if (!orderData) return null;
    
    try {
      return {
        name: orderData.name || 'N/A',
        total: orderData.totalPrice?.amount ? `${orderData.totalPrice.currencyCode} ${orderData.totalPrice.amount}` : 'N/A',
        status: orderData.fulfillmentStatus || 'Processing',
        date: orderData.processedAt ? new Date(orderData.processedAt).toLocaleDateString() : 'N/A'
      };
    } catch (error) {
      return null;
    }
  };

  const orderInfo = getOrderInfo();

  return (
    <Card>
      <BlockStack spacing="loose">
        {/* Dynamic Header with Real Order Data */}
        <BlockStack spacing="tight">
          <TextBlock emphasis="bold" size="large">🏋️ Fitness Extension</TextBlock>
          {!loading && orderInfo ? (
            <BlockStack spacing="tight">
              <InlineStack spacing="tight" blockAlignment="center">
                <TextBlock>Order: {orderInfo.name}</TextBlock>
                <Badge>{orderInfo.status}</Badge>
              </InlineStack>
              <TextBlock appearance="subdued">Total: {orderInfo.total}</TextBlock>
              <TextBlock appearance="subdued">Date: {orderInfo.date}</TextBlock>
            </BlockStack>
          ) : loading ? (
            <TextBlock>Loading order information...</TextBlock>
          ) : (
            <TextBlock>Welcome to your fitness dashboard!</TextBlock>
          )}
        </BlockStack>

        <Divider />

        {/* Available Classes */}
        <BlockStack spacing="tight">
          <TextBlock emphasis="bold">Available Fitness Classes</TextBlock>
          
          <InlineStack spacing="tight">
            <Button 
              kind={selectedClass === 'Yoga' ? "primary" : "secondary"}
              onPress={() => handleClassSelect('Yoga')}
            >
              🧘‍♀️ Yoga
            </Button>
            <Button 
              kind={selectedClass === 'HIIT' ? "primary" : "secondary"}
              onPress={() => handleClassSelect('HIIT')}
            >
              💪 HIIT
            </Button>
            <Button 
              kind={selectedClass === 'Pilates' ? "primary" : "secondary"}
              onPress={() => handleClassSelect('Pilates')}
            >
              🤸‍♀️ Pilates
            </Button>
          </InlineStack>
          
          {selectedClass && (
            <TextBlock>✅ Selected: {selectedClass}</TextBlock>
          )}
          
          <TextBlock>Class Schedule:</TextBlock>
          <TextBlock>• Morning Yoga (7:00 AM - 8:00 AM)</TextBlock>
          <TextBlock>• HIIT Training (6:00 PM - 7:00 PM)</TextBlock>
          <TextBlock>• Pilates (8:00 AM - 9:00 AM)</TextBlock>
        </BlockStack>

        <Divider />

        {/* Booking Section */}
        <BlockStack spacing="tight">
          <TextBlock emphasis="bold">Book Your Class</TextBlock>
          <TextBlock>Select your preferred time:</TextBlock>
          
          <InlineStack spacing="tight">
            <Button 
              kind={selectedTimeSlot === 'Morning' ? "primary" : "secondary"}
              onPress={() => handleTimeSlotSelect('Morning')}
            >
              Morning
            </Button>
            <Button 
              kind={selectedTimeSlot === 'Afternoon' ? "primary" : "secondary"}
              onPress={() => handleTimeSlotSelect('Afternoon')}
            >
              Afternoon
            </Button>
            <Button 
              kind={selectedTimeSlot === 'Evening' ? "primary" : "secondary"}
              onPress={() => handleTimeSlotSelect('Evening')}
            >
              Evening
            </Button>
          </InlineStack>
          
          {selectedTimeSlot && (
            <TextBlock>🕒 Selected: {selectedTimeSlot}</TextBlock>
          )}
          
          {selectedClass && selectedTimeSlot ? (
            <BlockStack spacing="tight">
              <TextBlock>Ready to book: {selectedClass} for {selectedTimeSlot}</TextBlock>
              <Button kind="primary" onPress={handleBookClass}>
                Confirm Booking
              </Button>
            </BlockStack>
          ) : (
            <TextBlock appearance="subdued">Please select a class and time slot</TextBlock>
          )}
        </BlockStack>

        <Divider />

        {/* Dashboard */}
        <BlockStack spacing="tight">
          <TextBlock emphasis="bold">Your Dashboard</TextBlock>
          
          {bookedClasses.length > 0 ? (
            <BlockStack spacing="tight">
              <TextBlock>Your Bookings:</TextBlock>
              {bookedClasses.map((booking, index) => (
                <InlineStack key={index} spacing="tight" blockAlignment="center">
                  <Badge>Booked</Badge>
                  <TextBlock>{booking}</TextBlock>
                </InlineStack>
              ))}
              <TextBlock>Total Classes: {bookedClasses.length}</TextBlock>
            </BlockStack>
          ) : (
            <TextBlock>No bookings yet - select a class above!</TextBlock>
          )}
          
          <TextBlock>Credits: {5 - bookedClasses.length} remaining</TextBlock>
          
          <InlineStack spacing="tight">
            <Badge>Active Member</Badge>
            <Badge>{5 - bookedClasses.length} Credits</Badge>
            {bookedClasses.length > 0 && <Badge>Fitness Fan</Badge>}
          </InlineStack>
        </BlockStack>

        {/* Footer */}
        <Divider />
        <TextBlock appearance="subdued">
          {bookedClasses.length > 0 
            ? `Great job! You've booked ${bookedClasses.length} classes. Keep it up! 🌟`
            : 'Start your fitness journey today! 🌟'
          }
        </TextBlock>
      </BlockStack>
    </Card>
  );
}