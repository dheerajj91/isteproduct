import type { Metadata } from "next";

import { EnquiriesTable } from "../../_components/EnquiriesTable";

export const metadata: Metadata = { title: "Enquiries" };

export default function Page() {
  return <EnquiriesTable />;
}
