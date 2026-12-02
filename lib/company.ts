/*
 * Author: Hardy Ahuja
 * Student ID: 000978668
 * Date: December 2026
 * Description: This file stores the Internet Movies Rental Company details that
 * appear in the footer and page metadata. It has no runtime input because the
 * values are fixed company facts that change only when the business does. It
 * processes nothing beyond grouping those facts into a single typed constant so
 * that no component hard codes its own copy of an address or phone number. The
 * output is the exported CompanyInfo interface and the IMR_COMPANY object, which
 * the layout passes to the Footer component as props.
 */

export interface CompanyInfo {
  name: string;
  shortName: string;
  tagline: string;
  addressLines: string[];
  phone: string;
  email: string;
  hours: string;
  foundedYear: number;
}

export const IMR_COMPANY: CompanyInfo = {
  name: "Internet Movies Rental Company",
  shortName: "IMR",
  tagline: "Every hero, every era, one catalog.",
  addressLines: ["890 Fifth Avenue, Suite 616", "Avengers Tower Plaza", "New York, NY 10021"],
  phone: "(212) 555-0616",
  email: "rentals@imr-cinema.ca",
  hours: "Open daily, 10:00 to 22:00 ET",
  foundedYear: 2008,
};
