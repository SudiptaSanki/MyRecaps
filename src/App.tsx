import { useEffect } from 'react';
import { Route, Switch } from 'wouter';
import { HomePage } from '@/pages/HomePage';
import { CreatePage } from '@/pages/CreatePage';
import { StudioPage } from '@/pages/StudioPage';
import { PrivacyPage } from '@/pages/PrivacyPage';
import { useProjectStore } from '@/lib/store/projectStore';

export function App() {
  const hydrateFromStorage = useProjectStore((s) => s.hydrateFromStorage);

  useEffect(() => {
    hydrateFromStorage();
  }, [hydrateFromStorage]);

  return (
    <Switch>
      <Route path="/" component={HomePage} />
      <Route path="/create" component={CreatePage} />
      <Route path="/studio" component={StudioPage} />
      <Route path="/privacy" component={PrivacyPage} />
      <Route>{() => <HomePage />}</Route>
    </Switch>
  );
}

export default App;
