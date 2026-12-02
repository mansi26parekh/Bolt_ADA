import type { Region } from "./types";

export const REGIONS: { id: Region; label: string; framework: string; reference: string }[] = [
  { id: "usa", label: "USA", framework: "ADA (Title II & III) / Section 508", reference: "WCAG 2.1 Level AA (DOJ ADA Title II rule); Section 508 incorporates WCAG 2.0 Level AA" },
  { id: "uk", label: "UK", framework: "Equality Act 2010 / Public Sector Bodies Accessibility Regulations 2018", reference: "WCAG 2.2 Level AA (GOV.UK guidance)" },
  { id: "eu", label: "EU", framework: "European Accessibility Act (Directive (EU) 2019/882) / Web Accessibility Directive", reference: "EN 301 549 (incorporates WCAG 2.1 Level AA)" },
  { id: "canada", label: "Canada", framework: "Accessible Canada Act / AODA (Ontario)", reference: "CAN/ASC-EN 301 549 (WCAG 2.1 Level AA); AODA references WCAG 2.0 Level AA" },
];
