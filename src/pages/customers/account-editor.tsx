import { useEffect, useState, useMemo } from "react";
import { FEATURE_MAP, filterById } from "../../constants/featureMap";
import { useFeatureAccess } from "../../hooks/useFeatureAccess";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { EditorScreen } from "../../components/catalogue/EditorScreen";
import { ConfirmDialog, ScreenLoader, useToast } from "../../components/ui";
import { readApiError } from "../../helpers/apiError";
import { getCustomerFormData, type CustomerFormData } from "../../services/formDataApi";
import { createCustomerAccount, deleteCustomerAccount, getCustomer, getCustomerAccount, updateCustomerAccount } from "../../services/customerApi";
import { AccountTab } from "./AccountTab";
import {
  ACCOUNT_TABS,
  accountFromRecord,
  accountMessageFor,
  accountTabFor,
  buildAccount,
  emptyAccount,
  focusAccountError,
  revealFormError,
  type AccountForm,
} from "./model";

const emptyData: CustomerFormData = { groups: [], locations: [], countries: [] };

export default function AccountEditor() {
  const { id } = useParams();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const toast = useToast();
  const [data, setData] = useState<CustomerFormData>(emptyData);
  const [form, setForm] = useState<AccountForm>(emptyAccount());
  const [tab, setTab] = useState(params.get("tab") || "account");
  const access = useFeatureAccess();
  const editorTabs = useMemo(() => filterById(access, FEATURE_MAP.customers.accountTabs, ACCOUNT_TABS), [access]);

  useEffect(() => {
    if (!editorTabs.some((item) => item.id === tab)) {
      setTab(editorTabs[0]?.id || "account");
    }
  }, [editorTabs, tab]);
  const [outstanding, setOutstanding] = useState(0);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formDataReady, setFormDataReady] = useState(false);
  const [recordReady, setRecordReady] = useState(!id && !params.get("customerId"));
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const ready = formDataReady && recordReady;

  useEffect(() => {
    let live = true;
    getCustomerFormData()
      .then((result) => {
        if (live) {
          setData(result);
          setFormDataReady(true);
        }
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
  }, [toast]);

  useEffect(() => {
    const preset = params.get("customerId");
    if (id || !preset) {
      return;
    }
    let live = true;
    getCustomer(preset)
      .then((customer) => {
        if (!live) {
          return;
        }
        setForm(emptyAccount(customer.id, customer.displayName, customer.companyName || customer.displayName, customer.email || ""));
        setRecordReady(true);
      })
      .catch((error) => {
        if (!live) {
          return;
        }
        toast.error(readApiError(error));
        setRecordReady(true);
      });
    return () => {
      live = false;
    };
  }, [id, params, toast]);

  useEffect(() => {
    if (!id) {
      return;
    }
    let live = true;
    getCustomerAccount(id)
      .then((record) => {
        if (!live) {
          return;
        }
        setForm(accountFromRecord(record));
        setOutstanding(record.outstanding);
        setRecordReady(true);
      })
      .catch((error) => {
        if (!live) {
          return;
        }
        toast.error(readApiError(error));
        navigate("/customers/accounts");
      });
    return () => {
      live = false;
    };
  }, [id, navigate, toast]);

  function submit() {
    const built = buildAccount(form);
    setErrors(built.errors);
    if (Object.keys(built.errors).length > 0) {
      const nextTab = accountTabFor(built.errors);
      setTab(nextTab);
      toast.error(accountMessageFor(built.errors, nextTab));
      revealFormError();
      return;
    }
    setSaving(true);
    const save = id ? updateCustomerAccount(id, built.request) : createCustomerAccount(built.request);
    save
      .then((saved) => {
        toast.success(id ? "On-account profile updated." : "On-account profile saved.");
        if (!id) {
          navigate(`/customers/accounts/${saved.id}`);
          return;
        }
        setOutstanding(saved.outstanding);
        setSaving(false);
      })
      .catch((error) => {
        const message = readApiError(error);
        const focus = focusAccountError(message);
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
      await deleteCustomerAccount(id);
      toast.success("On-account profile deleted.");
      navigate("/customers/accounts");
    } catch (error) {
      toast.error(readApiError(error));
      setDeleting(false);
      setConfirmDelete(false);
    }
  }

  if (!ready) {
    return <ScreenLoader label="Loading on-account profile" />;
  }

  return (
    <>
      <EditorScreen
        title={form.legalName.trim() || (id ? "Edit on-account profile" : "Add on-account profile")}
        context={form.customerName ? form.customerName : undefined}
        backTo="/customers/accounts"
        backLabel="On account"
        saving={saving}
        saveLabel="Save"
        onSubmit={submit}
        onDelete={id ? () => setConfirmDelete(true) : undefined}
        tabs={editorTabs}
        tab={tab}
        onTab={setTab}
      >
        <AccountTab tab={tab} form={form} errors={errors} data={data} accountId={id} outstanding={outstanding} onChange={setForm} />
      </EditorScreen>
      <ConfirmDialog
        open={confirmDelete}
        title="Delete on-account profile"
        message={`Delete ${form.legalName || "this account"}? Delete the invoices and payments on this account first.`}
        confirmLabel="Delete"
        busy={deleting}
        onConfirm={remove}
        onClose={() => setConfirmDelete(false)}
      />
    </>
  );
}
