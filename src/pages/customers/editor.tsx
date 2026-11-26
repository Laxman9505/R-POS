import { useEffect, useState, useMemo } from "react";
import { FEATURE_MAP, filterById } from "../../constants/featureMap";
import { useFeatureAccess } from "../../hooks/useFeatureAccess";
import { useNavigate, useParams } from "react-router-dom";
import { EditorScreen } from "../../components/catalogue/EditorScreen";
import { ConfirmDialog, ScreenLoader, useToast } from "../../components/ui";
import { readApiError } from "../../helpers/apiError";
import { getCustomerFormData, businessPrimaryLocationId, type CustomerFormData } from "../../services/formDataApi";
import { createCustomer, deleteCustomer, getCustomer, listCustomerAccounts, updateCustomer } from "../../services/customerApi";
import { CustomerTab } from "./CustomerTab";
import {
  CUSTOMER_TABS,
  buildCustomer,
  customerFromRecord,
  customerMessageFor,
  customerTabFor,
  emptyCustomer,
  focusCustomerError,
  revealFormError,
  type CustomerForm,
} from "./model";

const emptyData: CustomerFormData = { groups: [], locations: [], countries: [] };

export default function CustomerEditor() {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const [data, setData] = useState<CustomerFormData>(emptyData);
  const [form, setForm] = useState<CustomerForm>(emptyCustomer());
  const [tab, setTab] = useState("details");
  const access = useFeatureAccess();
  const editorTabs = useMemo(() => filterById(access, FEATURE_MAP.customers.customerTabs, CUSTOMER_TABS), [access]);

  useEffect(() => {
    if (!editorTabs.some((item) => item.id === tab)) {
      setTab(editorTabs[0]?.id || "details");
    }
  }, [editorTabs, tab]);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [hasAccount, setHasAccount] = useState(false);
  const [accountId, setAccountId] = useState<string>();
  const [member, setMember] = useState<{ id: string; number: string } | null>(null);
  const [formDataReady, setFormDataReady] = useState(false);
  const [recordReady, setRecordReady] = useState(!id);
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const ready = formDataReady && recordReady;

  useEffect(() => {
    let live = true;
    getCustomerFormData()
      .then((result) => {
        if (!live) {
          return;
        }
        setData(result);
        if (!id) {
          setForm((current) => {
            const fallback = result.groups.find((item) => item.isDefault) || result.groups[0];
            return {
              ...current,
              customerGroupId: current.customerGroupId || fallback?.id || "",
              homeLocationId: current.homeLocationId || businessPrimaryLocationId(result.locations),
            };
          });
        }
        setFormDataReady(true);
      })
      .catch((error) => {
        if (live) {
          toast.error(readApiError(error));
          setFormDataReady(true);
        }
      });
    return () => {
      live = false;
    };
  }, [id, toast]);

  useEffect(() => {
    if (!id) {
      return;
    }
    let live = true;
    getCustomer(id)
      .then(async (record) => {
        if (!live) {
          return;
        }
        setForm(customerFromRecord(record));
        setHasAccount(record.hasAccount);
        setMember(record.loyaltyMemberId && record.loyaltyMemberNumber ? { id: record.loyaltyMemberId, number: record.loyaltyMemberNumber } : null);
        if (record.hasAccount) {
          const accounts = await listCustomerAccounts({ page: 1, pageSize: 1, searchKeywords: "", sort: "", customerId: record.id });
          if (live) {
            setAccountId(accounts.data[0]?.id);
          }
        }
        setRecordReady(true);
      })
      .catch((error) => {
        if (!live) {
          return;
        }
        toast.error(readApiError(error));
        navigate("/customers");
      });
    return () => {
      live = false;
    };
  }, [id, navigate, toast]);

  function submit() {
    const built = buildCustomer(form);
    setErrors(built.errors);
    if (Object.keys(built.errors).length > 0) {
      const nextTab = customerTabFor(built.errors);
      setTab(nextTab);
      toast.error(customerMessageFor(built.errors, nextTab));
      revealFormError();
      return;
    }
    setSaving(true);
    const save = id ? updateCustomer(id, built.request) : createCustomer(built.request);
    save
      .then(() => {
        toast.success(id ? "Customer updated." : "Customer saved.");
        navigate("/customers");
      })
      .catch((error) => {
        const message = readApiError(error);
        const focus = focusCustomerError(message);
        if (focus.field) {
          setErrors({ [focus.field]: message });
          setTab(focus.tab);
          revealFormError();
        }
        toast.error(message);
        setSaving(false);
      });
  }

  async function remove() {
    if (!id) {
      return;
    }
    setDeleting(true);
    try {
      await deleteCustomer(id);
      toast.success("Customer deleted.");
      navigate("/customers");
    } catch (error) {
      toast.error(readApiError(error));
      setDeleting(false);
      setConfirmDelete(false);
    }
  }

  if (!ready) {
    return <ScreenLoader label="Loading customer" />;
  }

  return (
    <>
      <EditorScreen
        title={form.displayName.trim() || (id ? "Edit customer" : "Add customer")}
        context={form.customerNumber.trim() ? form.customerNumber.trim() : undefined}
        backTo="/customers"
        backLabel="Customers"
        saving={saving}
        saveLabel="Save"
        onSubmit={submit}
        onDelete={id ? () => setConfirmDelete(true) : undefined}
        tabs={editorTabs}
        tab={tab}
        onTab={setTab}
      >
        <CustomerTab tab={tab} form={form} errors={errors} data={data} customerId={id} hasAccount={hasAccount} accountId={accountId} member={member} onChange={setForm} />
      </EditorScreen>
      <ConfirmDialog
        open={confirmDelete}
        title="Delete customer"
        message={`Delete ${form.displayName || "this customer"}? Delete the on-account profile first if this customer has one.`}
        confirmLabel="Delete"
        busy={deleting}
        onConfirm={remove}
        onClose={() => setConfirmDelete(false)}
      />
    </>
  );
}
