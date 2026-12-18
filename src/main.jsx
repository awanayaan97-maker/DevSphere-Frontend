
import { createRoot } from 'react-dom/client'
import { createBrowserRouter, RouterProvider } from 'react-router-dom';
import { GoogleOAuthProvider } from "@react-oauth/google";
import Home from "./Pages/Home/Home"
import "./index.css";
import Layout from './Layouts/Layout'
import Explore from './Pages/Explore/Explore';
import Profile from './Pages/Profile/Profile';
import ProfileLayout from './Layouts/ProfileLayout';
import EditProfile from './Pages/EditProfile/EditProfile';
import Signup from './Pages/Signup/Signup';
import Login from './Pages/Login/Login';
import OTPVerification from './Pages/OTPVerification/OTPVerification';
import ForgotPassword from './Pages/ForgotPassword/ForgotPassword';
import ResetPassword from './Pages/ResetPassword/ResetPassword';
import Connections from './Pages/Connections/Connections';
import { ThemeProvider } from './Context/ThemeContext';
import CreateArticle from './Pages/CreateArticle/CreateArticle';
import DraftArticles from './Pages/DraftArticles/DraftArticles';
import ReadArticle from './Pages/ReadArticle/ReadArticle';
import PublicProfile from './Pages/PublicProfile/PublicProfile';
import { AuthProvider } from './Context/AuthContext';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import SingleLayout from './Layouts/SingleLayout';
import Bookmarks from './Pages/Bookmarks/Bookmarks';
import NotFound from './Components/NotFound/NotFound';
import Settings from './Pages/Settings/Settings';
import Community from './Pages/Community/Community';
import SinglePostPage from './Pages/SinglePostPage/SinglePostPage';
import { CommunityAIProvider } from './Context/CommunityAIContext';
import Dashboard from './Pages/Dashboard/Dashboard';
import { NetworkBanner } from './Components/NetworkBanner/NetworkBanner';
import { ReactQueryDevtools } from "@tanstack/react-query-devtools";
import AiAssistant from './Pages/AiAssistant/Assistant';


const queryClient = new QueryClient({
  defaultOptions: {
    queries: {

      staleTime: 1000 * 60 * 5,
      gcTime: 1000 * 60 * 30,
      refetchOnWindowFocus: false,
      refetchOnReconnect: true,
      networkMode: 'offlineFirst',
      retry: (failureCount, error) => {
        if (error?.status === 401 || error?.status === 404) {
          return false;
        }
        return failureCount < 1;
      },
    },
    mutations: {
      networkMode: 'online',
    },
  },
});


const router = createBrowserRouter([
  {
    element: <Layout />,
    // errorElement: <NotFound />,

    children: [
      {
        path: "/",
        element: <Home />
      },

      {
        path: "/explore",
        element: <Explore />
      },

      {
        path: "/profile",
        element: <Profile />
      },

      {
        path: "/drafts",
        element: <DraftArticles />
      },

      {
        path: "/user/:id",
        element: <PublicProfile />
      },

      {
        path: "/bookmarks",
        element: <Bookmarks />
      },

      {
        path: "/community",
        element: <Community />
      },

      {
        path: '/dashboard',
        element: <Dashboard />
      },

      {
        path: "/connections/:type",
        element: <Connections />
      },

    ]
  },

  {
    element: <ProfileLayout />,
    children: [
      {
        path: "/profile",
        element: <Profile />
      },

    ]
  },

  {
    element: <SingleLayout />,
    children: [

      {
        path: "/article/:id",
        element: <ReadArticle />
      },

      {
        path: "/article-editor/:id",
        element: <CreateArticle />
      },

      {
        path: "/article-editor",
        element: <CreateArticle />
      },

      {
        path: "/settings",
        element: <Settings />
      },


      {
        path: "/edit-profile",
        element: <EditProfile />
      },

      {
        path: "/community/post/:id",
        element: <SinglePostPage />
      },

    ]
  },

  {
    path: "/signup",
    element: <Signup />
  },

  {
    path: "/verify",
    element: <OTPVerification />
  },

  {
    path: "/login",
    element: <Login />
  },

  {
    path: "/forgot-password",
    element: <ForgotPassword />
  },

  {
    path: "/reset-password/:token",
    element: <ResetPassword />
  },

  {
    path: "*",
    element: <NotFound />
  },

  {
    path: '/ai/:id',
    element: <AiAssistant />
  }


]
)


createRoot(document.getElementById('root')).render(

  <GoogleOAuthProvider clientId={import.meta.env.VITE_GOOGLE_CLIENT_ID}>
    <QueryClientProvider client={queryClient}>
      <ReactQueryDevtools initialIsOpen={false} />
      <CommunityAIProvider>
        <ThemeProvider>
          <AuthProvider>
            <NetworkBanner />
            <RouterProvider router={router} />
          </AuthProvider>
        </ThemeProvider>
      </CommunityAIProvider>
    </QueryClientProvider>
  </GoogleOAuthProvider>
)
