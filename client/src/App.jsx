import PageMeta from "./components/PageMeta";
import {CatalogProvider} from "./services/catalog";
import { lazy, Suspense } from "react";
import { Routes, Route } from "react-router-dom";

import ScrollToTop from "./components/ScrollToTop";

const fromTravel = name => lazy(()=>import("./pages/Portal/Travel").then(m=>({default:m[name]})));
const fromAccount = name => lazy(()=>import("./pages/Portal/Account").then(m=>({default:m[name]})));
const Packages=fromTravel("Packages"),Booking=fromTravel("Booking"),Journal=fromTravel("Journal");
const Dashboard=fromAccount("Dashboard"),Recovery=fromAccount("Recovery");
const Admin=lazy(()=>import("./pages/Portal/Admin"));
const Info=lazy(()=>import("./pages/Portal/Information").then(m=>({default:m.Info})));
const Editor = lazy(() => import("./pages/TripPlanner/Editor"));
const Home = lazy(() => import("./pages/Home/Home"));
const Explore = lazy(() => import("./pages/Explore/Explore"));
const Hotels = lazy(() => import("./pages/Hotels/Hotels"));
const Restaurants = lazy(() => import("./pages/Restaurants/Restaurants"));
const DestinationDetails = lazy(() => import("./pages/DestinationDetails/DestinationDetails"));
const TripPlanner = lazy(() => import("./pages/TripPlanner/TripPlanner"));
const About = lazy(() => import("./pages/About/About"));
const Contact = lazy(() => import("./pages/Contact/Contact"));
const Auth = lazy(() => import("./pages/Auth/Auth"));

function App() {
  return (
    <CatalogProvider>
      {/* Scroll to top whenever the route changes */}
      <ScrollToTop /><PageMeta/>

      <Suspense fallback={<div className="route-loader" role="status">Preparing your journey…</div>}>
      <Routes>
        <Route path="/" element={<Home />} />

        <Route path="/explore" element={<Explore />} />

        <Route path="/hotels" element={<Hotels />} />

        <Route path="/restaurants" element={<Restaurants />} />

        <Route
          path="/destination/:id"
          element={<DestinationDetails />}
        />

        <Route
          path="/trip-planner"
          element={<TripPlanner />}
        />

        <Route path="/trip-planner/:id" element={<Editor />} />
        <Route path="*" element={<Info/>}/>
        <Route path="/about" element={<About />} />

        <Route path="/contact" element={<Contact />} />

        {["/packages","/packages/:id"].map(path=><Route key={path} path={path} element={<Packages/>}/>)}
        {["/booking","/booking/:ref"].map(path=><Route key={path} path={path} element={<Booking/>}/>)}
        {["/blog","/blog/:id"].map(path=><Route key={path} path={path} element={<Journal/>}/>)}
        {["/dashboard","/wishlist"].map(path=><Route key={path} path={path} element={<Dashboard/>}/>)}
        {["/forgot-password","/reset-password"].map(path=><Route key={path} path={path} element={<Recovery/>}/>)}
        {["/privacy","/terms","/credits"].map(path=><Route key={path} path={path} element={<Info/>}/>)}
        <Route path="/admin" element={<Admin/>}/>
        <Route path="/register" element={<Auth key="register"/>}/>
        <Route path="/login" element={<Auth/>}/>
        <Route path="/auth" element={<Auth />} />
      </Routes>
      </Suspense>
    </CatalogProvider>
  );
}

export default App;
