import { Suspense } from "react";
import { RoomClient, RoomLoading } from "./room-client";

export default function Page({ params }: { params: Promise<{ code: string }> }) {
  return (
    <Suspense fallback={<RoomLoading />}>
      <RoomGate params={params} />
    </Suspense>
  );
}

async function RoomGate({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  return <RoomClient code={code} />;
}
