import { getPublicData } from "@/lib/config";
import RegisterPage from "@/components/RegisterPage";

export const revalidate = 30;

export default async function Page() {
  const { settings, sponsors } = await getPublicData();
  return <RegisterPage settings={settings} sponsors={sponsors} />;
}
