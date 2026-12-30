import LoginForm from "./login-form";
import { Suspense } from "react";

async function LoginWithSearchParams({
  searchParams,
}: {
  searchParams: Promise<{ error?: string | string[] }>;
}) {
  const params = await searchParams;
  const authError = Array.isArray(params.error) ? params.error[0] : params.error;
  return <LoginForm authError={authError} />;
}

export default function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string | string[] }>;
}) {
  return (
    <Suspense fallback={<LoginForm />}>
      <LoginWithSearchParams searchParams={searchParams} />
    </Suspense>
  );
}
