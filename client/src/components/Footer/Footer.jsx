import {supportEmail,socialProfiles} from "../../services/publicContacts";
import { Link } from "react-router-dom";
import "./Footer.css";

import {
    FaEnvelope
} from "react-icons/fa6";

function Footer(){

    return(

        <footer className="footer">

            <div className="footer-container">

                <div className="footer-about">

                    <h2>Travel India</h2>

                    <p>
                        Discover India's most beautiful destinations,
                        luxury hotels, delicious restaurants and
                        unforgettable experiences with our smart
                        travel guide.
                    </p>

                </div>

                <div className="footer-links">

                    <h3>Quick Links</h3>

                    <ul>

                        <li><Link to="/">Home</Link></li>

                        <li><Link to="/packages">Packages</Link></li><li><Link to="/blog">Travel journal</Link></li><li><Link to="/about">About</Link></li>

                        <li><Link to="/explore">Destinations</Link></li>

                        <li><Link to="/hotels">Hotels</Link></li>

                        <li><Link to="/restaurants">Restaurants</Link></li>

                    </ul>

                </div>

                <div className="footer-links">

                    <h3>Explore</h3>

                    <ul>

                        <li><Link to="/trip-planner">Trip Planner</Link></li>

                        <li><Link to="/trip-planner#ani">AI Planner</Link></li>

                        <li><Link to="/contact">Contact us</Link></li>

                        <li><Link to="/explore">Popular Places</Link></li>

                        <li><Link to="/explore?category=Adventure">Adventure</Link></li>

                    </ul>

                </div>

                <div className="footer-contact">

                    <h3>Contact</h3>

                    <p><FaEnvelope/> <Link to="/contact">Send a message</Link></p>{supportEmail&&<a href={"mailto:"+supportEmail}>{supportEmail}</a>}{socialProfiles.map(([name,url])=><p key={name}><a href={url} target="_blank" rel="noreferrer">{name}</a></p>)}

                </div>

            </div>

            <div className="copyright">

                <Link to="/privacy">Privacy</Link> · <Link to="/terms">Terms</Link> · <Link to="/credits">Photo credits</Link> · <a href={"https://www.linkedin.com/sharing/share-offsite/?url="+encodeURIComponent(location.origin)} target="_blank" rel="noreferrer">Share on LinkedIn</a> · <button style={{color:"inherit"}} onClick={()=>window.scrollTo({top:0,behavior:"smooth"})}>Back to top</button>

            </div>

        </footer>

    )

}

export default Footer;