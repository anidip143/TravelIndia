import { Link } from "react-router-dom";
import Navbar from "../../components/Navbar/Navbar";
import Footer from "../../components/Footer/Footer";
import { LoadState } from "../TripPlanner/Library";
import { useResource, useToken, signInLink } from "../../services/planner";
import "../TripPlanner/Workspace.css";
import "./Portal.css";
export function Page({ title, intro, children }) {
  return (
    <div className="portal">
      <Navbar />
      <main className="travel-work">
        <header>
          <h1>{title}</h1>
          {intro && <p>{intro}</p>}
        </header>
        {children}
      </main>
      <Footer />
    </div>
  );
}
export function Data({ url, privatePage = false, children }) {
  const token = useToken(),
    r = useResource(privatePage && !token ? "" : url, privatePage ? token : "");
  if (privatePage && !token)
    return (
      <p>
        <Link to={signInLink()}>Sign in to continue</Link>
      </p>
    );
  return r.data ? (
    children(r.data, () => r.reload(true))
  ) : (
    <LoadState resource={r} />
  );
}
