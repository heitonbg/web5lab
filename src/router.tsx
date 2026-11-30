import { createBrowserRouter } from 'react-router';
import { Layout } from './pages/Layout.tsx';
import { HomePage } from './pages/HomePage.tsx';
import { ListRoute } from './pages/ListRoute.tsx';
import { NotFoundPage } from './pages/NotFoundPage.tsx';
import { TaskCard } from './components/TaskCard.tsx';

export const router = createBrowserRouter([
  {
    path: '/',
    element: <Layout />,
    children: [
      { index: true, element: <HomePage /> },
      {
        path: 'lists/:listId',
        element: <ListRoute />,
        children: [{ path: 'tasks/:taskId', element: <TaskCard /> }],
      },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
]);
