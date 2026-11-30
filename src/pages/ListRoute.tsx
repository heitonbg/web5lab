import { useParams } from 'react-router';
import { ListPage } from './ListPage.tsx';
import { NotFoundPage } from './NotFoundPage.tsx';

export function ListRoute() {
  const { listId } = useParams();
  if (!listId) return <NotFoundPage title="Список не найден" />;
  return <ListPage key={listId} listId={listId} />;
}
