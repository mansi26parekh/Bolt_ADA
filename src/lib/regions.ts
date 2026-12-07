import type { Region } from "./types";

export const REGIONS: {
  id: Region;
  label: string;
  framework: string;
  reference: string;
  meaning: string;
}[] = [
  {
    id: "usa",
    label: "USA",
    framework: "ADA (Title II & III) / Section 508",
    reference: "WCAG 2.1 Level AA (DOJ ADA Title II rule); Section 508 incorporates WCAG 2.0 Level AA",
    meaning: "Supports equal access to public services, businesses, and federally funded digital experiences for people with disabilities.",
  },
  {
    id: "uk",
    label: "UK",
    framework: "Equality Act 2010 / Public Sector Bodies Accessibility Regulations 2018",
    reference: "WCAG 2.2 Level AA (GOV.UK guidance)",
    meaning: "Helps organizations remove digital barriers under the Equality Act, with public bodies required to publish accessible websites and services.",
  },
  {
    id: "eu",
    label: "EU",
    framework: "European Accessibility Act (Directive (EU) 2019/882) / Web Accessibility Directive",
    reference: "EN 301 549 (incorporates WCAG 2.1 Level AA)",
    meaning: "Guides accessible digital products and services across the European market, including public-sector websites and covered consumer services.",
  },
  {
    id: "canada",
    label: "Canada",
    framework: "Accessible Canada Act / AODA (Ontario)",
    reference: "CAN/ASC-EN 301 549 (WCAG 2.1 Level AA); AODA references WCAG 2.0 Level AA",
    meaning: "Supports barrier-free digital access under federal and provincial accessibility requirements, including Ontario's AODA obligations.",
  },
];
