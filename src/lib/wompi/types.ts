export type CheckoutLineInput = {
  slug: string;
  quantity: number;
};

export type CheckoutCustomerInput = {
  fullName: string;
  email: string;
  phone: string;
  addressLine1: string;
  addressLine2?: string;
  city: string;
  region: string;
};

export type OrderStatus = "PENDING" | "APPROVED" | "DECLINED" | "VOIDED" | "ERROR";

export type StoredOrderLine = {
  slug: string;
  name: string;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
};

export type StoredOrder = {
  reference: string;
  status: OrderStatus;
  currency: "COP";
  amountInCents: number;
  subtotal: number;
  shipping: number;
  total: number;
  lines: StoredOrderLine[];
  customer: CheckoutCustomerInput;
  createdAt: string;
  updatedAt: string;
  transactionId?: string;
  paymentMethodType?: string;
  customerEmail?: string;
  saleId?: string;
  collectedAt?: string;
};

export type CheckoutSessionResponse = {
  publicKey: string;
  currency: "COP";
  amountInCents: number;
  reference: string;
  signatureIntegrity: string;
  redirectUrl: string;
  customerData: {
    email: string;
    fullName: string;
    phoneNumber: string;
    phoneNumberPrefix: string;
  };
  shippingAddress: {
    addressLine1: string;
    addressLine2?: string;
    country: string;
    city: string;
    phoneNumber: string;
    region: string;
    name: string;
  };
};

export type WompiTransaction = {
  id: string;
  amount_in_cents: number;
  reference: string;
  customer_email: string | null;
  currency: string;
  payment_method_type: string | null;
  status: OrderStatus | "PENDING";
  status_message?: string | null;
};
