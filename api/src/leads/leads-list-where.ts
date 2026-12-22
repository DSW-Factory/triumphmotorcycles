import { Prisma } from "@prisma/client";
import { ApiError } from "../common/errors";
import { argentinaDayEndUtc, argentinaDayStartUtc } from "./argentina-date-range";

export type LeadListFilterParams = {
  q?: string;
  firstName?: string;
  lastName?: string;
  email?: string;
  phone?: string;
  status?: string;
  from?: string;
  to?: string;
  dealerId?: string;
};

export function buildLeadSubmissionListWhere(params: LeadListFilterParams): Prisma.LeadSubmissionWhereInput {
  const where: Prisma.LeadSubmissionWhereInput = { AND: [] };
  const and = where.AND as Prisma.LeadSubmissionWhereInput[];

  if (params.status) {
    and.push({ status: params.status as Prisma.EnumLeadSubmissionStatusFilter["equals"] });
  }
  if (params.from || params.to) {
    const submittedAt: Prisma.DateTimeFilter = {};
    try {
      if (params.from) {
        submittedAt.gte = argentinaDayStartUtc(params.from.trim());
      }
      if (params.to) {
        submittedAt.lte = argentinaDayEndUtc(params.to.trim());
      }
    } catch {
      throw new ApiError(400, "INVALID_DATE_FILTER", "Fecha de filtro inválida.");
    }
    and.push({ submittedAt });
  }

  if (params.dealerId?.trim()) {
    const dealerValue = params.dealerId.trim();
    and.push({
      answers: {
        some: {
          OR: [
            { fieldKey: "dealerId", value: dealerValue },
            {
              fieldKey: { contains: "dealer", mode: "insensitive" },
              value: dealerValue,
            },
          ],
        },
      },
    });
  }

  const fieldFilter = (fieldKey: string, value: string) => ({
    answers: {
      some: {
        fieldKey,
        value: { contains: value, mode: "insensitive" as const },
      },
    },
  });

  if (params.firstName?.trim()) and.push(fieldFilter("firstName", params.firstName.trim()));
  if (params.lastName?.trim()) and.push(fieldFilter("lastName", params.lastName.trim()));
  if (params.email?.trim()) and.push(fieldFilter("email", params.email.trim()));
  if (params.phone?.trim()) and.push(fieldFilter("phone", params.phone.trim()));

  if (params.q?.trim()) {
    const needle = params.q.trim();
    const or: Prisma.LeadSubmissionWhereInput[] = [
      { answers: { some: { value: { contains: needle, mode: "insensitive" } } } },
    ];
    const asNum = Number(needle);
    if (Number.isInteger(asNum) && asNum > 0) {
      or.push({ submissionNumber: asNum });
    }
    and.push({ OR: or });
  }

  if (and.length === 0) {
    delete where.AND;
  }

  return where;
}