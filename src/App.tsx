import { CreatePage } from './features/create/CreatePage';
import { ViewPage } from './features/view/ViewPage';
import { LanguageProvider } from './i18n/LanguageProvider';

const id = new URLSearchParams(location.search).get('id');

export default function App() {
  return <LanguageProvider>{id ? <ViewPage id={id} /> : <CreatePage />}</LanguageProvider>;
}
