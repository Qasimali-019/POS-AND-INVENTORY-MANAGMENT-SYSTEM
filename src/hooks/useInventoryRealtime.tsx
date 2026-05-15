import { useEffect } from 'react';
import { io } from 'socket.io-client';

// Use your backend URL from env
const socket = io(import.meta.env.VITE_SOCKET_URL);

export function useInventoryRealtime(fetchProducts: () => void) {
  useEffect(() => {
    socket.on('inventory-updated', () => {
      fetchProducts();
    });
    return () => {
      socket.off('inventory-updated');
    };
  }, [fetchProducts]);
}