import * as React from 'react';

export class QueryClient {
  clear() {}
}

export function QueryClientProvider({ children }: any) {
  return <>{children}</>;
}

export function useQuery({ queryKey, queryFn }: any) {
  const [data, setData] = React.useState<any>(null);
  const [isLoading, setIsLoading] = React.useState(true);

  React.useEffect(() => {
    let active = true;
    if (queryFn) {
      Promise.resolve(queryFn())
        .then((res) => {
          if (active) {
            setData(res);
            setIsLoading(false);
          }
        })
        .catch(() => {
          if (active) {
            setIsLoading(false);
          }
        });
    } else {
      setIsLoading(false);
    }
    return () => {
      active = false;
    };
  }, [queryKey]);

  return {
    data: data || [],
    isLoading,
    isError: false,
    error: null,
    refetch: async () => {},
  };
}

export function useMutation() {
  return {
    mutate: () => {},
    mutateAsync: async () => {},
    isLoading: false,
    isSuccess: true,
  };
}

export function useQueryClient() {
  return new QueryClient();
}
