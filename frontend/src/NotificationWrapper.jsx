import { useEffect } from 'react';
import toast from 'react-hot-toast';
import socketService from './services/socket';
import { useAuth } from './context/AuthContext';

export default function NotificationWrapper({ children }) {
  const { user } = useAuth();

  useEffect(() => {
    if (user) {
      socketService.on('new_booking', (booking) => {
        toast.success(`New booking request from ${booking.owner?.companyName}!`, {
          duration: 6000,
          icon: '🚛'
        });
      });

      socketService.on('booking_confirmed', (booking) => {
        toast.success(`Booking confirmed by driver ${booking.driver?.user?.name}!`, {
          duration: 6000,
          icon: '✅'
        });
      });

      socketService.on('booking_cancelled', () => {
        toast.error(`A booking has been cancelled.`, {
          duration: 6000,
          icon: '❌'
        });
      });
    }

    return () => {
      socketService.off('new_booking');
      socketService.off('booking_confirmed');
      socketService.off('booking_cancelled');
    };
  }, [user]);

  return children;
}
