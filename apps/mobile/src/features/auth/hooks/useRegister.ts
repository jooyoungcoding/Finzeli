import { useMutation } from '@tanstack/react-query';
import { useAuthStore } from '../../../store/auth.store';
import { registerAccount } from '../../../service/auth/AuthService';
import type { AuthResponse, RegisterRequest } from '../type/auth.type';

export function useRegister() {
  const setSession = useAuthStore((state) => state.setSession);

  return useMutation<AuthResponse, Error, RegisterRequest>({
    mutationFn: registerAccount,
    onSuccess: async (auth) => {
      await setSession(auth);
    },
  });
}
