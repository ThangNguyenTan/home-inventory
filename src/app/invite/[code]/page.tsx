import { AuthenticatedHomeApp } from "@/components/AuthenticatedHomeApp";

export default async function InvitePage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code } = await params;
  return <AuthenticatedHomeApp initialInviteCode={decodeURIComponent(code)} />;
}
