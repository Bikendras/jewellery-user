export type InvoiceAddress = {
  firstName?: string;
  lastName?: string;
  address?: string;
  city?: string;
  state?: string;
  pinCode?: string;
  country?: string;
  mobile?: string;
  landmark?: string;
  stateCode?: string;
};

export type OrderInvoicePayload = {
  orderNumber: string;
  invoiceNumber: string;
  qrCode?: string;
  orderDate: string;
  invoiceDate: string;
  orderStatus?: string;
  invoiceCompanyName?: string;
  invoiceCompanyAddress?: string;
  companyGst?: string;
  companyPan?: string;
  companyState?: string;
  companyStateCode?: string;
  companyPo?: string;
  billingAddress?: InvoiceAddress | null;
  shippingAddress?: InvoiceAddress | null;
  products: Array<{
    sno: number;
    productName?: string;
    productCode?: string;
    hsnCode?: string;
    purity?: string;
    qty?: number;
    netWeight?: string;
    preDiscountValue?: string;
    discount?: string;
    finalPrice?: string;
  }>;
  payments: Array<{
    sno: number;
    mode?: string;
    number?: string;
    date?: string;
    customerName?: string;
    amount?: string;
  }>;
  gstDetails: Array<{ name?: string; amount?: string }>;
  paymentDetails: Array<{ name?: string; amount?: string }>;
  invoiceCertifyText?: string;
  gstPayable?: string;
  invoiceAmount?: string;
  customerName?: string;
  invoiceBottomText?: string;
};
