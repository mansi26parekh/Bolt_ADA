import type { Region } from "./types";

export const REGIONS: {
  id: Region;
  label: string;
  displayName: string;
  flag: string;
  shortFramework: string;
  framework: string;
  reference: string;
  meaning: string;
}[] = [
  {
    id: "usa",
    label: "USA",
    displayName: "United States",
    flag: "🇺🇸",
    shortFramework: "ADA · Section 508",
    framework: "ADA (Title II & III) / Section 508",
    reference: "WCAG 2.1 Level AA (DOJ ADA Title II rule); Section 508 incorporates WCAG 2.0 Level AA",
    meaning: "Promoting equal access to digital content and services.",
  },
  {
    id: "uk",
    label: "UK",
    displayName: "United Kingdom",
    flag: "🇬🇧",
    shortFramework: "Equality Act · Accessibility Regulations",
    framework: "Equality Act 2010 / Public Sector Bodies Accessibility Regulations 2018",
    reference: "WCAG 2.2 Level AA (GOV.UK guidance)",
    meaning: "Supporting inclusive and accessible digital experiences.",
  },
  {
    id: "eu",
    label: "EU",
    displayName: "European Union",
    flag: "🇪🇺",
    shortFramework: "EAA · WAD · EN 301 549",
    framework: "European Accessibility Act (Directive (EU) 2019/882) / Web Accessibility Directive",
    reference: "EN 301 549 (incorporates WCAG 2.1 Level AA)",
    meaning: "Accessibility requirements for covered digital products and services.",
  },
  {
    id: "canada",
    label: "Canada",
    displayName: "Canada",
    flag: "🇨🇦",
    shortFramework: "ACA · AODA",
    framework: "Accessible Canada Act / AODA (Ontario)",
    reference: "CAN/ASC-EN 301 549 (WCAG 2.1 Level AA); AODA references WCAG 2.0 Level AA",
    meaning: "Identifying and removing digital accessibility barriers.",
  },
];
