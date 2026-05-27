import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { Toaster } from 'sonner'
import { AppShell } from '../components/layout/AppShell'
import { useHotkeys } from '../hooks/useHotkeys'

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 2,
      refetchOnWindowFocus: false,
    },
  },
})

export function App() {
  // Global hotkeys listener
  useHotkeys()

  return (
    <QueryClientProvider client={queryClient}>
      <AppShell />
      <Toaster
        position="bottom-right"
        theme="dark"
        toastOptions={{
          style: {
            background: '#1e2535',
            border: '1px solid rgba(255,255,255,0.06)',
            color: '#ffffff',
          },
        }}
      />
    </QueryClientProvider>
  )
}
