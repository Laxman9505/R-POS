import { Suspense, lazy } from "react";
import { Navigate, RouterProvider, createBrowserRouter } from "react-router-dom";
import ProtectedRoute from "./components/shared/ProtectedRoute";
import { ScreenLoader } from "./components/ui";
import Layout from "./Layouts/Layout";
import "./styles/App.css";
import "./tail_wind.css";

const Home = lazy(() => import("./pages/home/index.tsx"));
const Sales = lazy(() => import("./pages/sales/index.tsx"));
const Products = lazy(() => import("./pages/products/index.tsx"));
const ProductEditor = lazy(() => import("./pages/products/editor.tsx"));
const ProductImport = lazy(() => import("./pages/products/import.tsx"));
const SkuEditor = lazy(() => import("./pages/products/sku.tsx"));
const MissingDetails = lazy(() => import("./pages/products/MissingDetails.tsx"));
const Categories = lazy(() => import("./pages/categories/index.tsx"));
const CategoryEditor = lazy(() => import("./pages/categories/editor.tsx"));
const Brands = lazy(() => import("./pages/brands/index.tsx"));
const BrandEditor = lazy(() => import("./pages/brands/editor.tsx"));
const Suppliers = lazy(() => import("./pages/suppliers/index.tsx"));
const SupplierEditor = lazy(() => import("./pages/suppliers/editor.tsx"));
const PurchaseOrderEditor = lazy(() => import("./pages/suppliers/purchase-order-editor.tsx"));
const ReceiptEditor = lazy(() => import("./pages/suppliers/receipt-editor.tsx"));
const CreditNoteEditor = lazy(() => import("./pages/suppliers/credit-note-editor.tsx"));
const InvoiceEditor = lazy(() => import("./pages/suppliers/invoice-editor.tsx"));
const Inventory = lazy(() => import("./pages/inventory/index.tsx"));
const StockAdjustmentEditor = lazy(() => import("./pages/inventory/editor.tsx"));
const RecallEditor = lazy(() => import("./pages/inventory/recall-editor.tsx"));
const TransferEditor = lazy(() => import("./pages/inventory/transfer-editor.tsx"));
const StocktakeEditor = lazy(() => import("./pages/inventory/stocktake-editor.tsx"));
const Customers = lazy(() => import("./pages/customers/index.tsx"));
const Promotions = lazy(() => import("./pages/promotions/index.tsx"));
const PromotionEditor = lazy(() => import("./pages/promotions/editor.tsx"));
const PromotionCase = lazy(() => import("./pages/promotions/PromotionCase.tsx"));
const Labels = lazy(() => import("./pages/labels/index.tsx"));
const PriceChanges = lazy(() => import("./pages/price-changes/index.tsx"));
const PriceChangeEditor = lazy(() => import("./pages/price-changes/editor.tsx"));
const PriceChangeCase = lazy(() => import("./pages/price-changes/PriceChangeCase.tsx"));
const Loyalty = lazy(() => import("./pages/loyalty/index.tsx"));
const GiftCardEditor = lazy(() => import("./pages/loyalty/gift-card-editor.tsx"));
const GiftCardCase = lazy(() => import("./pages/loyalty/GiftCardCase.tsx"));
const MemberCase = lazy(() => import("./pages/loyalty/MemberCase.tsx"));
const StoreCreditCase = lazy(() => import("./pages/loyalty/StoreCreditCase.tsx"));
const CustomerEditor = lazy(() => import("./pages/customers/editor.tsx"));
const CustomerGroupEditor = lazy(() => import("./pages/customers/group-editor.tsx"));
const CustomerAccountEditor = lazy(() => import("./pages/customers/account-editor.tsx"));
const CustomerInvoiceEditor = lazy(() => import("./pages/customers/invoice.tsx"));
const CustomerPaymentEditor = lazy(() => import("./pages/customers/payment.tsx"));
const Settings = lazy(() => import("./pages/settings/index.tsx"));
const LocationEditor = lazy(() => import("./pages/head-office/location-editor.tsx"));
const Staffs = lazy(() => import("./pages/staffs/index.tsx"));
const HeadOffice = lazy(() => import("./pages/head-office/index.tsx"));
const StoreGroupEditor = lazy(() => import("./pages/head-office/store-group-editor.tsx"));
const PriceBookEditor = lazy(() => import("./pages/head-office/price-book-editor.tsx"));
const FranchiseeEditor = lazy(() => import("./pages/head-office/franchisee-editor.tsx"));
const CompanyEditor = lazy(() => import("./pages/head-office/company-editor.tsx"));
const PrinterEditor = lazy(() => import("./pages/devices/printer-editor.tsx"));
const RegisterEditor = lazy(() => import("./pages/devices/register-editor.tsx"));
const PosDeviceEditor = lazy(() => import("./pages/devices/pos-device-editor.tsx"));
const ReceiptTemplateEditor = lazy(() => import("./pages/devices/receipt-template-editor.tsx"));
const StaffEditor = lazy(() => import("./pages/staffs/staff-editor.tsx"));
const RoleEditor = lazy(() => import("./pages/staffs/role-editor.tsx"));
const Reports = lazy(() => import("./pages/reports/index.tsx"));
const Platform = lazy(() => import("./pages/platform/index.tsx"));
const PlatformBusinessCase = lazy(() => import("./pages/platform/BusinessCase.tsx"));
const Login = lazy(() => import("./pages/admin-auth/login.tsx"));
const Register = lazy(() => import("./pages/admin-auth/register.tsx"));
const ForgotPassword = lazy(() => import("./pages/admin-auth/forgot-password.tsx"));
const SetPassword = lazy(() => import("./pages/admin-auth/set-password.tsx"));
const PageNotFound = lazy(() => import("./pages/page-not-found"));

function App() {
  const router = createBrowserRouter([
    {
      path: "/login",
      element: (
        <Suspense fallback={null}>
          <Login />
        </Suspense>
      ),
    },
    {
      path: "/register",
      element: (
        <Suspense fallback={null}>
          <Register />
        </Suspense>
      ),
    },
    {
      path: "/set-password",
      element: (
        <Suspense fallback={null}>
          <SetPassword />
        </Suspense>
      ),
    },
    {
      path: "/forgot-password",
      element: (
        <Suspense fallback={null}>
          <ForgotPassword />
        </Suspense>
      ),
    },
    {
      element: (
        <ProtectedRoute>
          <Layout />
        </ProtectedRoute>
      ),
      children: [
        {
          path: "/",
          element: (
            <Suspense fallback={null}>
              <Home />
            </Suspense>
          ),
        },
        {
          path: "/sales",
          element: (
            <Suspense fallback={null}>
              <Sales />
            </Suspense>
          ),
        },
        {
          path: "/products",
          element: (
            <Suspense fallback={<ScreenLoader label="Loading products" />}>
              <Products />
            </Suspense>
          ),
        },
        {
          path: "/products/import",
          element: (
            <Suspense fallback={<ScreenLoader label="Loading import" />}>
              <ProductImport />
            </Suspense>
          ),
        },
        {
          path: "/products/missing",
          element: (
            <Suspense fallback={<ScreenLoader label="Loading missing details" />}>
              <MissingDetails />
            </Suspense>
          ),
        },
        {
          path: "/products/new",
          element: (
            <Suspense fallback={<ScreenLoader label="Loading product" />}>
              <ProductEditor />
            </Suspense>
          ),
        },
        {
          path: "/products/:productId/skus/new",
          element: (
            <Suspense fallback={<ScreenLoader label="Loading SKU" />}>
              <SkuEditor />
            </Suspense>
          ),
        },
        {
          path: "/products/:productId/skus/:skuId",
          element: (
            <Suspense fallback={<ScreenLoader label="Loading SKU" />}>
              <SkuEditor />
            </Suspense>
          ),
        },
        {
          path: "/products/:id",
          element: (
            <Suspense fallback={<ScreenLoader label="Loading product" />}>
              <ProductEditor />
            </Suspense>
          ),
        },
        {
          path: "/categories",
          element: (
            <Suspense fallback={<ScreenLoader label="Loading categories" />}>
              <Categories />
            </Suspense>
          ),
        },
        {
          path: "/categories/new",
          element: (
            <Suspense fallback={<ScreenLoader label="Loading category" />}>
              <CategoryEditor />
            </Suspense>
          ),
        },
        {
          path: "/categories/:id",
          element: (
            <Suspense fallback={<ScreenLoader label="Loading category" />}>
              <CategoryEditor />
            </Suspense>
          ),
        },
        {
          path: "/brands",
          element: (
            <Suspense fallback={<ScreenLoader label="Loading brands" />}>
              <Brands />
            </Suspense>
          ),
        },
        {
          path: "/brands/new",
          element: (
            <Suspense fallback={<ScreenLoader label="Loading brand" />}>
              <BrandEditor />
            </Suspense>
          ),
        },
        {
          path: "/brands/:id",
          element: (
            <Suspense fallback={<ScreenLoader label="Loading brand" />}>
              <BrandEditor />
            </Suspense>
          ),
        },
        {
          path: "/suppliers",
          element: (
            <Suspense fallback={<ScreenLoader label="Loading suppliers" />}>
              <Suppliers />
            </Suspense>
          ),
        },
        {
          path: "/suppliers/orders",
          element: (
            <Suspense fallback={<ScreenLoader label="Loading purchase orders" />}>
              <Suppliers />
            </Suspense>
          ),
        },
        {
          path: "/suppliers/orders/new",
          element: (
            <Suspense fallback={<ScreenLoader label="Loading purchase order" />}>
              <PurchaseOrderEditor />
            </Suspense>
          ),
        },
        {
          path: "/suppliers/orders/:id",
          element: (
            <Suspense fallback={<ScreenLoader label="Loading purchase order" />}>
              <PurchaseOrderEditor />
            </Suspense>
          ),
        },
        {
          path: "/suppliers/receipts",
          element: (
            <Suspense fallback={<ScreenLoader label="Loading deliveries" />}>
              <Suppliers />
            </Suspense>
          ),
        },
        {
          path: "/suppliers/receipts/new",
          element: (
            <Suspense fallback={<ScreenLoader label="Loading delivery" />}>
              <ReceiptEditor />
            </Suspense>
          ),
        },
        {
          path: "/suppliers/receipts/:id",
          element: (
            <Suspense fallback={<ScreenLoader label="Loading delivery" />}>
              <ReceiptEditor />
            </Suspense>
          ),
        },
        {
          path: "/suppliers/invoices",
          element: (
            <Suspense fallback={<ScreenLoader label="Loading invoices" />}>
              <Suppliers />
            </Suspense>
          ),
        },
        {
          path: "/suppliers/invoices/new",
          element: (
            <Suspense fallback={<ScreenLoader label="Loading supplier invoice" />}>
              <InvoiceEditor />
            </Suspense>
          ),
        },
        {
          path: "/suppliers/invoices/:id",
          element: (
            <Suspense fallback={<ScreenLoader label="Loading supplier invoice" />}>
              <InvoiceEditor />
            </Suspense>
          ),
        },
        {
          path: "/suppliers/credits",
          element: (
            <Suspense fallback={<ScreenLoader label="Loading credit notes" />}>
              <Suppliers />
            </Suspense>
          ),
        },
        {
          path: "/suppliers/credits/new",
          element: (
            <Suspense fallback={<ScreenLoader label="Loading credit note" />}>
              <CreditNoteEditor />
            </Suspense>
          ),
        },
        {
          path: "/suppliers/credits/:id",
          element: (
            <Suspense fallback={<ScreenLoader label="Loading credit note" />}>
              <CreditNoteEditor />
            </Suspense>
          ),
        },
        {
          path: "/suppliers/new",
          element: (
            <Suspense fallback={<ScreenLoader label="Loading supplier" />}>
              <SupplierEditor />
            </Suspense>
          ),
        },
        {
          path: "/suppliers/:id",
          element: (
            <Suspense fallback={<ScreenLoader label="Loading supplier" />}>
              <SupplierEditor />
            </Suspense>
          ),
        },
        {
          path: "/inventory",
          element: (
            <Suspense fallback={<ScreenLoader label="Loading inventory" />}>
              <Inventory />
            </Suspense>
          ),
        },
        {
          path: "/inventory/movements",
          element: (
            <Suspense fallback={<ScreenLoader label="Loading stock history" />}>
              <Inventory />
            </Suspense>
          ),
        },
        {
          path: "/inventory/adjustments/new",
          element: (
            <Suspense fallback={<ScreenLoader label="Loading stock adjustment" />}>
              <StockAdjustmentEditor />
            </Suspense>
          ),
        },
        {
          path: "/inventory/adjustments/:id",
          element: (
            <Suspense fallback={<ScreenLoader label="Loading stock adjustment" />}>
              <StockAdjustmentEditor />
            </Suspense>
          ),
        },
        {
          path: "/inventory/transfers",
          element: (
            <Suspense fallback={<ScreenLoader label="Loading transfers" />}>
              <Inventory />
            </Suspense>
          ),
        },
        {
          path: "/inventory/transfers/new",
          element: (
            <Suspense fallback={<ScreenLoader label="Loading stock transfer" />}>
              <TransferEditor />
            </Suspense>
          ),
        },
        {
          path: "/inventory/transfers/:id",
          element: (
            <Suspense fallback={<ScreenLoader label="Loading stock transfer" />}>
              <TransferEditor />
            </Suspense>
          ),
        },
        {
          path: "/inventory/stocktakes",
          element: (
            <Suspense fallback={<ScreenLoader label="Loading stocktakes" />}>
              <Inventory />
            </Suspense>
          ),
        },
        {
          path: "/inventory/stocktakes/new",
          element: (
            <Suspense fallback={<ScreenLoader label="Loading stocktake" />}>
              <StocktakeEditor />
            </Suspense>
          ),
        },
        {
          path: "/inventory/stocktakes/:id",
          element: (
            <Suspense fallback={<ScreenLoader label="Loading stocktake" />}>
              <StocktakeEditor />
            </Suspense>
          ),
        },
        {
          path: "/inventory/recalls",
          element: (
            <Suspense fallback={<ScreenLoader label="Loading recalls" />}>
              <Inventory />
            </Suspense>
          ),
        },
        {
          path: "/inventory/replenishment",
          element: (
            <Suspense fallback={<ScreenLoader label="Loading replenishment" />}>
              <Inventory />
            </Suspense>
          ),
        },
        {
          path: "/inventory/stock-levels",
          element: (
            <Suspense fallback={<ScreenLoader label="Loading stock levels" />}>
              <Inventory />
            </Suspense>
          ),
        },
        {
          path: "/inventory/recalls/new",
          element: (
            <Suspense fallback={<ScreenLoader label="Loading recall" />}>
              <RecallEditor />
            </Suspense>
          ),
        },
        {
          path: "/inventory/recalls/:id",
          element: (
            <Suspense fallback={<ScreenLoader label="Loading recall" />}>
              <RecallEditor />
            </Suspense>
          ),
        },
        {
          path: "/promotions",
          element: (
            <Suspense fallback={<ScreenLoader label="Loading promotions" />}>
              <Promotions />
            </Suspense>
          ),
        },
        {
          path: "/promotions/new",
          element: (
            <Suspense fallback={<ScreenLoader label="Loading offer" />}>
              <PromotionEditor />
            </Suspense>
          ),
        },
        {
          path: "/promotions/:id",
          element: (
            <Suspense fallback={<ScreenLoader label="Loading offer" />}>
              <PromotionCase />
            </Suspense>
          ),
        },
        {
          path: "/promotions/:id/edit",
          element: (
            <Suspense fallback={<ScreenLoader label="Loading offer" />}>
              <PromotionEditor />
            </Suspense>
          ),
        },
        {
          path: "/labels",
          element: (
            <Suspense fallback={<ScreenLoader label="Loading labels" />}>
              <Labels />
            </Suspense>
          ),
        },
        {
          path: "/labels/history",
          element: (
            <Suspense fallback={<ScreenLoader label="Loading labels" />}>
              <Labels />
            </Suspense>
          ),
        },
        {
          path: "/price-changes",
          element: (
            <Suspense fallback={<ScreenLoader label="Loading price changes" />}>
              <PriceChanges />
            </Suspense>
          ),
        },
        {
          path: "/price-changes/new",
          element: (
            <Suspense fallback={<ScreenLoader label="Loading price change" />}>
              <PriceChangeEditor />
            </Suspense>
          ),
        },
        {
          path: "/price-changes/:id",
          element: (
            <Suspense fallback={<ScreenLoader label="Loading price change" />}>
              <PriceChangeCase />
            </Suspense>
          ),
        },
        {
          path: "/price-changes/:id/edit",
          element: (
            <Suspense fallback={<ScreenLoader label="Loading price change" />}>
              <PriceChangeEditor />
            </Suspense>
          ),
        },
        {
          path: "/loyalty",
          element: (
            <Suspense fallback={<ScreenLoader label="Loading gift cards" />}>
              <Loyalty />
            </Suspense>
          ),
        },
        {
          path: "/loyalty/program",
          element: (
            <Suspense fallback={<ScreenLoader label="Loading loyalty" />}>
              <Loyalty />
            </Suspense>
          ),
        },
        {
          path: "/loyalty/members",
          element: (
            <Suspense fallback={<ScreenLoader label="Loading loyalty" />}>
              <Loyalty />
            </Suspense>
          ),
        },
        {
          path: "/loyalty/members/:id",
          element: (
            <Suspense fallback={<ScreenLoader label="Loading member" />}>
              <MemberCase />
            </Suspense>
          ),
        },
        {
          path: "/loyalty/store-credit",
          element: (
            <Suspense fallback={<ScreenLoader label="Loading loyalty" />}>
              <Loyalty />
            </Suspense>
          ),
        },
        {
          path: "/loyalty/store-credit/:id",
          element: (
            <Suspense fallback={<ScreenLoader label="Loading store credit" />}>
              <StoreCreditCase />
            </Suspense>
          ),
        },
        {
          path: "/loyalty/gift-cards",
          element: (
            <Suspense fallback={<ScreenLoader label="Loading gift cards" />}>
              <Loyalty />
            </Suspense>
          ),
        },
        {
          path: "/loyalty/designs",
          element: (
            <Suspense fallback={<ScreenLoader label="Loading gift cards" />}>
              <Loyalty />
            </Suspense>
          ),
        },
        {
          path: "/loyalty/settings",
          element: (
            <Suspense fallback={<ScreenLoader label="Loading gift cards" />}>
              <Loyalty />
            </Suspense>
          ),
        },
        {
          path: "/loyalty/gift-cards/new",
          element: (
            <Suspense fallback={<ScreenLoader label="Loading gift card" />}>
              <GiftCardEditor />
            </Suspense>
          ),
        },
        {
          path: "/loyalty/gift-cards/:id",
          element: (
            <Suspense fallback={<ScreenLoader label="Loading gift card" />}>
              <GiftCardCase />
            </Suspense>
          ),
        },
        {
          path: "/customers",
          element: (
            <Suspense fallback={<ScreenLoader label="Loading customers" />}>
              <Customers />
            </Suspense>
          ),
        },
        {
          path: "/customers/groups",
          element: (
            <Suspense fallback={<ScreenLoader label="Loading customer groups" />}>
              <Customers />
            </Suspense>
          ),
        },
        {
          path: "/customers/groups/new",
          element: (
            <Suspense fallback={<ScreenLoader label="Loading customer group" />}>
              <CustomerGroupEditor />
            </Suspense>
          ),
        },
        {
          path: "/customers/groups/:id",
          element: (
            <Suspense fallback={<ScreenLoader label="Loading customer group" />}>
              <CustomerGroupEditor />
            </Suspense>
          ),
        },
        {
          path: "/customers/accounts",
          element: (
            <Suspense fallback={<ScreenLoader label="Loading on-account customers" />}>
              <Customers />
            </Suspense>
          ),
        },
        {
          path: "/customers/accounts/new",
          element: (
            <Suspense fallback={<ScreenLoader label="Loading on-account profile" />}>
              <CustomerAccountEditor />
            </Suspense>
          ),
        },
        {
          path: "/customers/accounts/:accountId/invoices/new",
          element: (
            <Suspense fallback={<ScreenLoader label="Loading invoice" />}>
              <CustomerInvoiceEditor />
            </Suspense>
          ),
        },
        {
          path: "/customers/accounts/:accountId/invoices/:invoiceId",
          element: (
            <Suspense fallback={<ScreenLoader label="Loading invoice" />}>
              <CustomerInvoiceEditor />
            </Suspense>
          ),
        },
        {
          path: "/customers/accounts/:accountId/payments/new",
          element: (
            <Suspense fallback={<ScreenLoader label="Loading payment" />}>
              <CustomerPaymentEditor />
            </Suspense>
          ),
        },
        {
          path: "/customers/accounts/:accountId/payments/:paymentId",
          element: (
            <Suspense fallback={<ScreenLoader label="Loading payment" />}>
              <CustomerPaymentEditor />
            </Suspense>
          ),
        },
        {
          path: "/customers/accounts/:id",
          element: (
            <Suspense fallback={<ScreenLoader label="Loading on-account profile" />}>
              <CustomerAccountEditor />
            </Suspense>
          ),
        },
        {
          path: "/customers/new",
          element: (
            <Suspense fallback={<ScreenLoader label="Loading customer" />}>
              <CustomerEditor />
            </Suspense>
          ),
        },
        {
          path: "/customers/:id",
          element: (
            <Suspense fallback={<ScreenLoader label="Loading customer" />}>
              <CustomerEditor />
            </Suspense>
          ),
        },
        {
          path: "/settings",
          element: (
            <Suspense fallback={<ScreenLoader label="Loading settings" />}>
              <Settings />
            </Suspense>
          ),
        },
        {
          path: "/settings/reporting-groups",
          element: (
            <Suspense fallback={<ScreenLoader label="Loading settings" />}>
              <Settings />
            </Suspense>
          ),
        },
        {
          path: "/settings/service-charges",
          element: (
            <Suspense fallback={<ScreenLoader label="Loading service charges" />}>
              <Settings />
            </Suspense>
          ),
        },
        {
          path: "/settings/refund-reasons",
          element: (
            <Suspense fallback={<ScreenLoader label="Loading refund reasons" />}>
              <Settings />
            </Suspense>
          ),
        },
        {
          path: "/settings/order-types",
          element: (
            <Suspense fallback={<ScreenLoader label="Loading order types" />}>
              <Settings />
            </Suspense>
          ),
        },
        {
          path: "/settings/stock-areas",
          element: (
            <Suspense fallback={<ScreenLoader label="Loading stock areas" />}>
              <Settings />
            </Suspense>
          ),
        },
        {
          path: "/settings/units",
          element: (
            <Suspense fallback={<ScreenLoader label="Loading units" />}>
              <Settings />
            </Suspense>
          ),
        },
        {
          path: "/settings/item-fields",
          element: (
            <Suspense fallback={<ScreenLoader label="Loading item fields" />}>
              <Settings />
            </Suspense>
          ),
        },
        {
          path: "/settings/tax",
          element: (
            <Suspense fallback={<ScreenLoader label="Loading tax settings" />}>
              <Settings />
            </Suspense>
          ),
        },
        {
          path: "/head-office",
          element: (
            <Suspense fallback={<ScreenLoader label="Loading head office" />}>
              <HeadOffice />
            </Suspense>
          ),
        },
        {
          path: "/head-office/locations",
          element: (
            <Suspense fallback={<ScreenLoader label="Loading locations" />}>
              <HeadOffice />
            </Suspense>
          ),
        },
        {
          path: "/head-office/locations/new",
          element: (
            <Suspense fallback={<ScreenLoader label="Loading location" />}>
              <LocationEditor />
            </Suspense>
          ),
        },
        {
          path: "/head-office/locations/:id",
          element: (
            <Suspense fallback={<ScreenLoader label="Loading location" />}>
              <LocationEditor />
            </Suspense>
          ),
        },
        {
          path: "/head-office/companies",
          element: (
            <Suspense fallback={<ScreenLoader label="Loading companies" />}>
              <HeadOffice />
            </Suspense>
          ),
        },
        {
          path: "/head-office/companies/new",
          element: (
            <Suspense fallback={<ScreenLoader label="Loading company" />}>
              <CompanyEditor />
            </Suspense>
          ),
        },
        {
          path: "/head-office/companies/:id",
          element: (
            <Suspense fallback={<ScreenLoader label="Loading company" />}>
              <CompanyEditor />
            </Suspense>
          ),
        },
        {
          path: "/head-office/store-groups",
          element: (
            <Suspense fallback={<ScreenLoader label="Loading store groups" />}>
              <HeadOffice />
            </Suspense>
          ),
        },
        {
          path: "/head-office/store-groups/new",
          element: (
            <Suspense fallback={<ScreenLoader label="Loading store group" />}>
              <StoreGroupEditor />
            </Suspense>
          ),
        },
        {
          path: "/head-office/store-groups/:id",
          element: (
            <Suspense fallback={<ScreenLoader label="Loading store group" />}>
              <StoreGroupEditor />
            </Suspense>
          ),
        },
        {
          path: "/head-office/distribution",
          element: (
            <Suspense fallback={<ScreenLoader label="Loading distribution" />}>
              <HeadOffice />
            </Suspense>
          ),
        },
        {
          path: "/head-office/price-books",
          element: (
            <Suspense fallback={<ScreenLoader label="Loading price books" />}>
              <HeadOffice />
            </Suspense>
          ),
        },
        {
          path: "/head-office/price-books/new",
          element: (
            <Suspense fallback={<ScreenLoader label="Loading price book" />}>
              <PriceBookEditor />
            </Suspense>
          ),
        },
        {
          path: "/head-office/price-books/:id",
          element: (
            <Suspense fallback={<ScreenLoader label="Loading price book" />}>
              <PriceBookEditor />
            </Suspense>
          ),
        },
        {
          path: "/head-office/franchisees",
          element: (
            <Suspense fallback={<ScreenLoader label="Loading franchisees" />}>
              <HeadOffice />
            </Suspense>
          ),
        },
        {
          path: "/head-office/franchisees/new",
          element: (
            <Suspense fallback={<ScreenLoader label="Loading franchisee" />}>
              <FranchiseeEditor />
            </Suspense>
          ),
        },
        {
          path: "/head-office/franchisees/:id",
          element: (
            <Suspense fallback={<ScreenLoader label="Loading franchisee" />}>
              <FranchiseeEditor />
            </Suspense>
          ),
        },
        {
          path: "/platform",
          element: (
            <Suspense fallback={<ScreenLoader label="Loading platform" />}>
              <Platform />
            </Suspense>
          ),
        },
        {
          path: "/platform/activity",
          element: (
            <Suspense fallback={<ScreenLoader label="Loading activity" />}>
              <Platform />
            </Suspense>
          ),
        },
        {
          path: "/platform/audit",
          element: (
            <Suspense fallback={<ScreenLoader label="Loading the audit" />}>
              <Platform />
            </Suspense>
          ),
        },
        {
          path: "/platform/businesses/:id",
          element: (
            <Suspense fallback={<ScreenLoader label="Loading business" />}>
              <PlatformBusinessCase />
            </Suspense>
          ),
        },
        {
          path: "/staffs",
          element: (
            <Suspense fallback={<ScreenLoader label="Loading staff" />}>
              <Staffs />
            </Suspense>
          ),
        },
        {
          path: "/staffs/roles",
          element: (
            <Suspense fallback={<ScreenLoader label="Loading roles" />}>
              <Staffs />
            </Suspense>
          ),
        },
        {
          path: "/staffs/roles/new",
          element: (
            <Suspense fallback={<ScreenLoader label="Loading role" />}>
              <RoleEditor />
            </Suspense>
          ),
        },
        {
          path: "/staffs/roles/:id",
          element: (
            <Suspense fallback={<ScreenLoader label="Loading role" />}>
              <RoleEditor />
            </Suspense>
          ),
        },
        {
          path: "/staffs/new",
          element: (
            <Suspense fallback={<ScreenLoader label="Loading staff" />}>
              <StaffEditor />
            </Suspense>
          ),
        },
        {
          path: "/staffs/:id",
          element: (
            <Suspense fallback={<ScreenLoader label="Loading staff" />}>
              <StaffEditor />
            </Suspense>
          ),
        },
        {
          path: "/devices",
          element: (
            <Suspense fallback={<ScreenLoader label="Loading devices" />}>
              <Settings />
            </Suspense>
          ),
        },
        {
          path: "/devices/registers",
          element: (
            <Suspense fallback={<ScreenLoader label="Loading registers" />}>
              <Settings />
            </Suspense>
          ),
        },
        {
          path: "/devices/pos-devices",
          element: (
            <Suspense fallback={<ScreenLoader label="Loading devices" />}>
              <Settings />
            </Suspense>
          ),
        },
        {
          path: "/devices/receipt-templates",
          element: (
            <Suspense fallback={<ScreenLoader label="Loading receipt templates" />}>
              <Settings />
            </Suspense>
          ),
        },
        {
          path: "/devices/receipt-templates/new",
          element: (
            <Suspense fallback={<ScreenLoader label="Loading receipt template" />}>
              <ReceiptTemplateEditor />
            </Suspense>
          ),
        },
        {
          path: "/devices/receipt-templates/:id",
          element: (
            <Suspense fallback={<ScreenLoader label="Loading receipt template" />}>
              <ReceiptTemplateEditor />
            </Suspense>
          ),
        },
        {
          path: "/devices/printers/new",
          element: (
            <Suspense fallback={<ScreenLoader label="Loading printer" />}>
              <PrinterEditor />
            </Suspense>
          ),
        },
        {
          path: "/devices/printers/:id",
          element: (
            <Suspense fallback={<ScreenLoader label="Loading printer" />}>
              <PrinterEditor />
            </Suspense>
          ),
        },
        {
          path: "/devices/registers/new",
          element: (
            <Suspense fallback={<ScreenLoader label="Loading register" />}>
              <RegisterEditor />
            </Suspense>
          ),
        },
        {
          path: "/devices/registers/:id",
          element: (
            <Suspense fallback={<ScreenLoader label="Loading register" />}>
              <RegisterEditor />
            </Suspense>
          ),
        },
        {
          path: "/devices/pos-devices/new",
          element: (
            <Suspense fallback={<ScreenLoader label="Loading device" />}>
              <PosDeviceEditor />
            </Suspense>
          ),
        },
        {
          path: "/devices/pos-devices/:id",
          element: (
            <Suspense fallback={<ScreenLoader label="Loading device" />}>
              <PosDeviceEditor />
            </Suspense>
          ),
        },
        {
          path: "/reports",
          element: (
            <Suspense fallback={null}>
              <Reports />
            </Suspense>
          ),
        },
        {
          path: "/404",
          element: (
            <Suspense fallback={null}>
              <PageNotFound />
            </Suspense>
          ),
        },
        { path: "*", element: <Navigate to="/404" replace /> },
      ],
    },
  ]);

  return <RouterProvider router={router} />;
}

export default App;
