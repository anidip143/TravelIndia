import "./Auth.css";

import { useState } from "react";

import {
    FaUser,
    FaEnvelope,
    FaLock,
    FaEye,
    FaEyeSlash,
    FaGoogle
} from "react-icons/fa";

import cloud from "../../assets/auth/cloud.png";
import plane from "../../assets/auth/plane.png";
import travel from "../../assets/auth/travel.png";

function Auth(){

const [signup,setSignup]=useState(false);

const [showPassword,setShowPassword]=useState(false);

return(

<div className="auth-page">

<img src={cloud} className="cloud" alt="" />

<img src={plane} className="plane" alt="" />

<div className="overlay"></div>

<div className="auth-container">

<div className="left">

<img src={travel} alt="" />

<h1>Travel India AI</h1>

<p>

Plan your perfect trip with Artificial Intelligence.

Discover destinations, hotels, restaurants and
download your itinerary in seconds.

</p>

</div>

<div className="right">

<div className="glass-card">

<h2>

{signup ? "Create Account" : "Welcome Back"}

</h2>

<p>

{signup ?

"Create your account to continue"

:

"Login to continue your journey"

}

</p>

<form>

{signup && (

<div className="input-box">

<FaUser/>

<input

type="text"

placeholder="Full Name"

/>

</div>

)}

<div className="input-box">

<FaEnvelope/>

<input

type="email"

placeholder="Email Address"

/>

</div>

<div className="input-box">

<FaLock/>

<input

type={showPassword ? "text":"password"}

placeholder="Password"

/>

<div

className="eye"

onClick={()=>setShowPassword(!showPassword)}

>

{

showPassword ?

<FaEyeSlash/>

:

<FaEye/>

}

</div>

</div>

<button>

{signup ?

"Create Account"

:

"Login"

}

</button>

</form>

<div className="divider">

<span>OR</span>

</div>

<button className="google-btn">

<FaGoogle/>

Continue with Google

</button>

<div className="switch">

{

signup ?

<>

Already have an account?

<span onClick={()=>setSignup(false)}>

 Login

</span>

</>

:

<>

Don't have an account?

<span onClick={()=>setSignup(true)}>

 Sign Up

</span>

</>

}

</div>

</div>

</div>

</div>

</div>

);

}

export default Auth;