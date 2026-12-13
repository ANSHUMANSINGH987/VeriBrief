import type { ProjectType } from "@/types/veribrief";

export interface SampleRequest {
  id: string;
  label: string;
  projectType: ProjectType;
  text: string;
}

export const SAMPLE_REQUESTS: SampleRequest[] = [
  {
    id: "vague-whatsapp",
    label: "Vague 2-Line WhatsApp",
    projectType: "website",
    text: "Hey, need a modern website for my bakery quickly. Keep it clean and simple, maybe add online ordering if possible. Let me know cost ASAP.",
  },
  {
    id: "contradictory-startup",
    label: "Contradictory Startup Email",
    projectType: "app",
    text: "Hi, we need a full mobile app with user login, payments, admin dashboard, and AI chat. Needs to be super simple and ready by next Monday. We'll send the logo later.",
  },
  {
    id: "half-baked-redesign",
    label: "Half-Baked Redesign",
    projectType: "design",
    text: "Can you redesign our landing page to look more premium like Stripe? We want better conversions, fresh colors, and mobile support. Not sure about copy yet.",
  },
  {
    id: "clearer-partial-brief",
    label: "Clearer Partial Brief",
    projectType: "website",
    text: "Build a 3-page portfolio site (Home, Projects, Contact) in Next.js. I will provide all text and images by Friday. Must be deployed on Vercel by Dec 28. Budget is fixed at ₹25,000.",
  },
];
