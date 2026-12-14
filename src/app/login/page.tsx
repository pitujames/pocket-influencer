import { Radio } from "lucide-react";
import { GoogleLoginButton } from "@/components/GoogleLoginButton";
import { googleLoginConfigured } from "@/lib/auth-config";

export default function Login() {
  return <main style={{minHeight:"100vh",display:"grid",placeItems:"center",padding:20}}>
    <section className="surface" style={{width:"100%",maxWidth:420,textAlign:"center",padding:38}}>
      <span className="mark" style={{margin:"0 auto"}}><Radio size={20}/></span>
      <h1 style={{fontSize:30,marginBottom:8}}>Welcome to Pocket Influencer</h1>
      <p className="muted">Your all-in-one viral short-form production studio.</p>
      <GoogleLoginButton configured={googleLoginConfigured()}/>
      <p className="muted" style={{fontSize:11,marginTop:18}}>Secure Google OAuth. No password to remember.</p>
    </section>
  </main>;
}
