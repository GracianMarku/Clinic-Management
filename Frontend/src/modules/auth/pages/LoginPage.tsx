import { useState, type FormEvent } from "react";

export default function LoginPage() {
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");

    function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    console.log("Email:", email);
    console.log("Password entered:", password.length > 0);
}

return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 px-5">
        <div className="w-full max-w-d rounded-xl border bg-white p-8 shadow-sm">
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

          <button type="submit" className="w-full rounded-lg bg-teal-700 px-4 py-2.5 font-medium text-white hover:bg-teal-800"> Sign In </button>
        </form>
      </div>
    </div>
  );
}
    