import { PageIntro } from "@/components/ui/PageIntro";

export default function HomePage() {
  return (
    <PageIntro
      kicker="मुंबई"
      title="Mumbai Local, by Gen Z Bombay"
      doodle="star"
      lede={
        <>
          Your city. Your next stop. <span lang="mr">आपली मुंबई, तुमचा पुढचा थांबा.</span>
        </>
      }
    />
  );
}
