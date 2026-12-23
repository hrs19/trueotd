import { useEffect, useState } from 'react';
import App from './App';
import { Header, type Route } from './components/Header';
import ValuePage from './pages/ValuePage';

const routeOf = (): Route => (location.hash.startsWith('#/value') ? 'value' : 'calc');

/**
 * Hash routing works on any static host (no server rewrites). Both pages stay mounted so
 * switching tabs never loses what the user typed; the inactive one is just hidden.
 */
export default function Root() {
  const [route, setRoute] = useState<Route>(routeOf);
  // The Value check page is only built once it has been visited, then kept so its inputs survive tab switches.
  const [visitedValue, setVisitedValue] = useState(route === 'value');
  useEffect(() => {
    const on = () => { const r = routeOf(); setRoute(r); if (r === 'value') setVisitedValue(true); scrollTo(0, 0); };
    addEventListener('hashchange', on);
    return () => removeEventListener('hashchange', on);
  }, []);
  return (
    <>
      <Header route={route} />
      <div id="page-calc" hidden={route !== 'calc'}><App active={route === 'calc'} /></div>
      {visitedValue && <div id="page-value" hidden={route !== 'value'}><ValuePage /></div>}
    </>
  );
}
