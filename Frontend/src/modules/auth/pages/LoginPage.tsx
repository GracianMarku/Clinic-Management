import { useState, type FormEvent } from "react";
import axios from "axios";
import { login } from "../sdk/authApi";
import { useNavigate } from "react-router-dom"

export default function LoginPage() {
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState(false);

    const navigate = useNavigate();

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
  event.preventDefault();

  setIsLoading(true);
  setError("");
  setSuccess(false);

  try {
    const response = await login({
      email,
      password,
    });

    console.log("Authenticated user:", {
      email: response.email,
      role: response.role,
    });

  navigate("/dashboard", { replace: true });
  } catch (err: unknown) {
    if (axios.isAxiosError(err)) {
      if (err.response?.status === 401) {
        setError("Invalid email or password.");
      } else if (!err.response) {
        setError("Cannot connect to the backend server.");
      } else {
        setError("Login failed. Please try again.");
      }
    } else {
      setError("An unexpected error occurred.");
    }
  } finally {
    setIsLoading(false);
  }
}

return (
    <div className="flex min-h-screen w-full items-center justify-center bg-slate-50 px-4 py-10">
         <div className="w-full max-w-[420px] rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
            <h1 className="text-2xl font-semibold"> Clinic Management </h1>

            <p className="mt-2 text-sm text-slate-500"> Sign in to your account </p>

            <form onSubmit={handleSubmit} className="mt-8 space-y-5">
          <div>
            <label htmlFor="email" className="mb-2 block text-sm font-medium"> Email </label>

            <input id="email" type="email" required value={email} onChange={(event) => setEmail(event.target.value)} className="w-full rounded-lg border px-3 py-2" placeholder="doctor@clinic.com" />
          </div>

          <div>
            <label htmlFor="password" className="mb-2 block text-sm font-medium">Password</label>

            <input id="password" type="password" required value={password} onChange={(event) => setPassword(event.target.value)} className="w-full rounded-lg border px-3 py-2" placeholder="Enter your password"/>
          </div>

          <button type="submit" disabled={isLoading} className="w-full rounded-lg bg-teal-700 px-4 py-2.5 font-medium text-white hover:bg-teal-800"> Sign In </button>
        
          {error && ( <p role="alert" className="text-sm text-red-600"> {error} </p>)}

          {success && ( <p role="status" className="text-sm text-teal-700"> Login successful! Backend authentication is working. </p>)}
        </form>
      </div>
    </div>
  );
}
