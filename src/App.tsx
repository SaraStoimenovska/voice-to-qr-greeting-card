import { CreatePage } from './features/create/CreatePage';
import { ViewPage } from './features/view/ViewPage';

const id = new URLSearchParams(location.search).get('id');

export default function App() {
  return id ? <ViewPage id={id} /> : <CreatePage />;
}