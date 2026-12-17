export type WompiWidgetCheckoutConfig = {
  currency: "COP";
  amountInCents: number;
  reference: string;
  publicKey: string;
  signature: { integrity: string };
  redirectUrl?: string;
  customerData?: {
    email: string;
    fullName: string;
    phoneNumber: string;
    phoneNumberPrefix: string;
  };
  shippingAddress?: {
    addressLine1: string;
    addressLine2?: string;
    country: string;
    city: string;
    phoneNumber: string;
    region: string;
    name: string;
  };
};

export type WompiWidgetResult = {
  transaction: {
    id: string;
    status: string;
    reference: string;
  };
};

declare global {
  interface Window {
    WidgetCheckout?: new (config: WompiWidgetCheckoutConfig) => {
      open: (callback: (result: WompiWidgetResult) => void) => void;
    };
  }
}

export {};
