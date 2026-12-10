import type { Metadata } from "next";

import { CategoriesManager } from "../../_components/CategoriesManager";

export const metadata: Metadata = { title: "Categories" };

export default function Page() {
  return <CategoriesManager />;
}
