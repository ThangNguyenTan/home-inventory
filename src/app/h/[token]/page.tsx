import { HouseholdApp } from "@/components/HouseholdApp";

export default async function HouseholdPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  return <HouseholdApp token={token} />;
}
