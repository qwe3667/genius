import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { getTheoriesByUser, getStoriesByUser, getReport, getProfile, saveTheory, saveStory, updateStory, saveReport, updateProfileActivity } from '../lib/firebase-queries';

export const useUserTheories = (userId: string | undefined) => {
  return useQuery({
    queryKey: ['theories', userId],
    queryFn: () => getTheoriesByUser(userId!),
    enabled: !!userId,
    retry: false,
  });
};

export const useUserStories = (userId: string | undefined) => {
  return useQuery({
    queryKey: ['stories', userId],
    queryFn: () => getStoriesByUser(userId!),
    enabled: !!userId,
    retry: false,
  });
};

export const useUserReport = (userId: string | undefined) => {
  return useQuery({
    queryKey: ['report', userId],
    queryFn: () => getReport(userId!),
    enabled: !!userId,
    retry: false,
  });
};

export const useUserProfile = (userId: string | undefined) => {
  return useQuery({
    queryKey: ['profile', userId],
    queryFn: () => getProfile(userId!),
    enabled: !!userId,
    retry: false,
  });
};

export const useUpdateActivity = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ userId, displayName }: { userId: string; displayName: string }) => 
      updateProfileActivity(userId, displayName),
    onSuccess: (_, { userId }) => {
      queryClient.invalidateQueries({ queryKey: ['profile', userId] });
    }
  });
};
