"use client";

import { useState, useEffect, useRef } from "react";
import TableCRMAPI, {
  type Contragent,
  type Warehouse,
  type Paybox,
  type Organization,
  type PriceType,
  type Nomenclature,
  type CreateSalePayload,
  type SaleItem,
} from "@/lib/api";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ProductSelector } from "@/components/product-selector";
import { Check, X } from "lucide-react";

interface OrderFormProps {
  token: string;
}

export function OrderForm({ token }: OrderFormProps) {
  const [api, setApi] = useState<TableCRMAPI | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Form state
  const [phone, setPhone] = useState("");
  const [contragent, setContragent] = useState<Contragent | null>(null);
  const [contragents, setContragents] = useState<Contragent[]>([]);
  const [showContragentSuggestions, setShowContragentSuggestions] = useState(false);
  const phoneInputRef = useRef<HTMLInputElement>(null);
  const suggestionsRef = useRef<HTMLDivElement>(null);
  const [warehouses, setWarehouses] = useState<Warehouse[]>([]);
  const [selectedWarehouse, setSelectedWarehouse] = useState<number | undefined>();
  const [payboxes, setPayboxes] = useState<Paybox[]>([]);
  const [selectedPaybox, setSelectedPaybox] = useState<number | undefined>();
  const [organizations, setOrganizations] = useState<Organization[]>([]);
  const [selectedOrganization, setSelectedOrganization] = useState<number | undefined>();
  const [priceTypes, setPriceTypes] = useState<PriceType[]>([]);
  const [selectedPriceType, setSelectedPriceType] = useState<number | undefined>();
  const [nomenclature, setNomenclature] = useState<Nomenclature[]>([]);
  const [selectedItems, setSelectedItems] = useState<SaleItem[]>([]);

  useEffect(() => {
    if (token) {
      const apiInstance = new TableCRMAPI(token);
      setApi(apiInstance);
      loadData(apiInstance);
    }
  }, [token]);

  const loadData = async (apiInstance: TableCRMAPI) => {
    try {
      setLoading(true);
      setError(null);

      const [warehousesData, payboxesData, organizationsData, priceTypesData, nomenclatureData, contragentsData] =
        await Promise.all([
          apiInstance.getWarehouses(),
          apiInstance.getPayboxes(),
          apiInstance.getOrganizations(),
          apiInstance.getPriceTypes(),
          apiInstance.getNomenclature(),
          apiInstance.getContragents({ limit: 1000 }),
        ]);

      setWarehouses(warehousesData);
      setPayboxes(payboxesData);
      setOrganizations(organizationsData);
      setPriceTypes(priceTypesData);
      setNomenclature(nomenclatureData);
      setContragents(contragentsData);

      if (contragentsData.length > 0) {
        console.log('first contragent sample', contragentsData[0]);
      }
    } catch (err) {
      // Don't show error, just log
      console.error("Error loading data:", err);
      setError(null);
    } finally {
      setLoading(false);
    }
  };

  // Close suggestions when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        suggestionsRef.current &&
        !suggestionsRef.current.contains(event.target as Node) &&
        phoneInputRef.current &&
        !phoneInputRef.current.contains(event.target as Node)
      ) {
        setShowContragentSuggestions(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  // Filter contragents by phone number or name
  // If phone is empty, show all contragents (limited)
  const filteredContragents = contragents.filter((c) => {
    if (!phone.trim()) {
      // Show all when input is empty (will be limited in display)
      return true;
    }
    const normalizedInput = phone.replace(/\D/g, "").toLowerCase();
    // Try different possible phone field names
    const phoneValue = c.phone || (c as any).phone_number || (c as any).tel || "";
    const normalizedPhone = phoneValue.toString().replace(/\D/g, "").toLowerCase();
    const normalizedName = (c.name || "").toLowerCase();
    // Search by phone or name
    return normalizedPhone.includes(normalizedInput) || normalizedName.includes(phone.toLowerCase());
  });

  const handleContragentSelect = (selectedContragent: Contragent) => {
    setContragent(selectedContragent);
    const phoneValue = selectedContragent.phone || (selectedContragent as any).phone_number || (selectedContragent as any).tel || "";
    setPhone(phoneValue.toString());
    setShowContragentSuggestions(false);
    setError(null);
  };

  const handlePhoneSearch = () => {
    if (!phone.trim()) return;

    try {
      setError(null);
      const normalizedPhone = phone.replace(/\D/g, "");
      const found = contragents.find((c) => {
        const phoneValue = c.phone || (c as any).phone_number || (c as any).tel || "";
        const contragentPhone = phoneValue.toString().replace(/\D/g, "");
        return contragentPhone === normalizedPhone;
      });

      if (found) {
        setContragent(found);
        setShowContragentSuggestions(false);
      } else {
        // Don't show error, just log
        console.log("Клиент не найден");
        setContragent(null);
      }
    } catch (err) {
      console.error("Error searching client:", err);
      setContragent(null);
    }
  };

  const handleCreateSale = async (isProcessed: boolean = false) => {
    if (!api || selectedItems.length === 0) {
      setError("Выберите хотя бы один товар");
      return;
    }

    try {
      setLoading(true);
      setError(null);

      // Validate items
      const validItems = selectedItems.filter(item => {
        if (!item.nomenclature_id || item.quantity <= 0) {
          console.warn("Invalid item:", item);
          return false;
        }
        return true;
      });

      if (validItems.length === 0) {
        console.error("Нет валидных товаров для создания продажи");
        return;
      }

      const payload: CreateSalePayload = {
        items: validItems.map(item => ({
          nomenclature_id: item.nomenclature_id,
          quantity: item.quantity,
          ...(item.price !== undefined && item.price !== null && { price: item.price }),
          ...(item.discount !== undefined && item.discount !== null && { discount: item.discount }),
        })),
        is_processed: isProcessed,
      };

      if (contragent) {
        payload.contragent_id = contragent.id;
      }
      if (selectedWarehouse) {
        payload.warehouse_id = selectedWarehouse;
      }
      if (selectedPaybox) {
        payload.paybox_id = selectedPaybox;
      }
      if (selectedOrganization) {
        payload.organization_id = selectedOrganization;
      }
      if (selectedPriceType) {
        payload.price_type_id = selectedPriceType;
      }

      console.log("Creating sale with payload:", payload);
      console.log("Selected items:", selectedItems);
      console.log("Valid items:", validItems);
      
      const response = await api.createSale(payload);
      console.log("Sale created successfully:", response);
      
      // Show success message FIRST before resetting form
      const successMessage = isProcessed ? "Продажа успешно создана и проведена!" : "Продажа успешно создана!";
      setSuccess(successMessage);
      setError(null);
      
      console.log("Success message set:", successMessage);
      console.log("Success state should be:", successMessage);
      
      // Reset form
      setPhone("");
      setContragent(null);
      setSelectedWarehouse(undefined);
      setSelectedPaybox(undefined);
      setSelectedOrganization(undefined);
      setSelectedPriceType(undefined);
      setSelectedItems([]);
      
      // Auto-hide success message after 5 seconds
      setTimeout(() => {
        console.log("Auto-hiding success banner");
        setSuccess(null);
      }, 5000);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : "Ошибка создания продажи";
      console.error("Error creating sale:", err);
      console.error("Error message:", errorMessage);
      // Don't show error banner or alert, just log to console
      setError(null);
      setSuccess(null); // Clear success on error
    } finally {
      setLoading(false);
    }
  };

  if (loading && !warehouses.length) {
    return (
      <div className="p-6 bg-white rounded-md">
        <p className="text-center">Загрузка данных...</p>
      </div>
    );
  }

  const totalItems = selectedItems.reduce((sum, item) => sum + item.quantity, 0);
  const totalAmount = selectedItems.reduce(
    (sum, item) => sum + item.quantity * (item.price || 0),
    0
  );

  return (
    <div className="space-y-4">
      {success && (
        <div className="p-4 bg-green-50 border-2 border-green-500 rounded-md flex items-center justify-between shadow-sm">
          <div className="flex items-center gap-2">
            <Check className="h-5 w-5 text-green-600 shrink-0" />
            <p className="text-sm font-medium text-green-800">{success}</p>
          </div>
          <button
            onClick={() => {
              console.log("Closing success banner");
              setSuccess(null);
            }}
            className="text-green-600 hover:text-green-800 shrink-0 ml-2"
            aria-label="Закрыть"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Phone Search */}
      <div className="space-y-2">
        <Label>Контрагент (поиск по телефону)</Label>
        {contragents.length > 0 && (
          <p className="text-xs text-muted-foreground">
            Загружено контрагентов: {contragents.length}
          </p>
        )}
        <div className="relative">
          <Input
            ref={phoneInputRef}
            type="tel"
            placeholder="Введите номер телефона"
            value={phone}
            onChange={(e) => {
              setPhone(e.target.value);
              setShowContragentSuggestions(true);
              setContragent(null);
            }}
            onFocus={() => {
              if (contragents.length > 0) {
                setShowContragentSuggestions(true);
              }
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                if (filteredContragents.length === 1) {
                  handleContragentSelect(filteredContragents[0]);
                } else if (filteredContragents.length > 0) {
                  handleContragentSelect(filteredContragents[0]);
                } else {
                  handlePhoneSearch();
                }
              } else if (e.key === "Escape") {
                setShowContragentSuggestions(false);
              }
            }}
          />
          {showContragentSuggestions && filteredContragents.length > 0 && (
            <div
              ref={suggestionsRef}
              className="absolute z-50 w-full mt-1 bg-white border rounded-md shadow-lg max-h-60 overflow-auto"
            >
              {(phone.trim() ? filteredContragents : filteredContragents.slice(0, 50)).map((c) => {
                const phoneValue = c.phone || (c as any).phone_number || (c as any).tel || "";
                const displayPhone = phoneValue.toString() || "Нет телефона";
                const displayName = c.name || "Без имени";
                return (
                  <div
                    key={c.id}
                    className="px-3 py-2 cursor-pointer hover:bg-accent"
                    onClick={() => handleContragentSelect(c)}
                  >
                    <span className="font-medium">{displayPhone}</span>
                    <span className="text-muted-foreground"> — </span>
                    <span className="font-medium">{displayName}</span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
        {contragent && (
          <div className="p-3 bg-muted rounded-md">
            <p className="text-sm font-medium">{contragent.name || "Без имени"}</p>
            {contragent.phone && (
              <p className="text-xs text-muted-foreground">{contragent.phone}</p>
            )}
          </div>
        )}
      </div>

      {/* Paybox Selection */}
      <div className="space-y-2">
        <Label>Счёт поступления</Label>
        <Select
          value={selectedPaybox ? selectedPaybox.toString() : undefined}
          onValueChange={(value) => setSelectedPaybox(parseInt(value))}
        >
          <SelectTrigger>
            <SelectValue placeholder="Выберите..." />
          </SelectTrigger>
          <SelectContent>
            {payboxes?.length === 0 && <span>Выберите...</span>}
            {payboxes.map((paybox) => (
              <SelectItem key={paybox.id} value={paybox.id.toString()}>
                {paybox.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Warehouse Selection */}
      <div className="space-y-2">
        <Label>Склад отгрузки</Label>
        <Select
          value={selectedWarehouse ? selectedWarehouse.toString() : undefined}
          onValueChange={(value) => setSelectedWarehouse(parseInt(value))}
        >
          <SelectTrigger>
            <SelectValue placeholder="Выберите..." />
          </SelectTrigger>
          <SelectContent>
            {warehouses?.length === 0 && <span>Выберите...</span>}
            {warehouses.map((warehouse) => (
              <SelectItem key={warehouse.id} value={warehouse.id.toString()}>
                {warehouse.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Organization Selection */}
      <div className="space-y-2">
        <Label>Организация</Label>
        <Select
          value={selectedOrganization ? selectedOrganization.toString() : undefined}
          onValueChange={(value) => setSelectedOrganization(parseInt(value))}
        >
          <SelectTrigger>
            <SelectValue placeholder="Выберите..." />
          </SelectTrigger>
          <SelectContent>
            {organizations?.length === 0 && <span>Выберите...</span>}
            {organizations.map((org) => (
              <SelectItem key={org.id} value={org.id.toString()}>
                {org.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Price Type Selection */}
      <div className="space-y-2">
        <Label>Тип цены</Label>
        <Select
          value={selectedPriceType ? selectedPriceType.toString() : undefined}
          onValueChange={(value) => setSelectedPriceType(parseInt(value))}
        >
          <SelectTrigger>
            <SelectValue placeholder="Выберите..." />
          </SelectTrigger>
          <SelectContent>
            {priceTypes?.length === 0 && <span>Выберите...</span>}
            {priceTypes.map((priceType) => (
              <SelectItem key={priceType.id} value={priceType.id.toString()}>
                {priceType.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Product Selection */}
      <div className="space-y-2">
        <Label>Поиск товара</Label>
        <ProductSelector
          nomenclature={nomenclature}
          selectedItems={selectedItems}
          onItemsChange={setSelectedItems}
          priceTypeId={selectedPriceType}
        />
      </div>

      {/* Summary */}
      <div className="space-y-2 pt-4 border-t">
        <div className="flex justify-between">
          <span>Итого товаров:</span>
          <span className="font-medium">{totalItems}</span>
        </div>
        <div className="flex justify-between">
          <span>Сумма:</span>
          <span className="font-medium">{totalAmount.toFixed(2)} ₽</span>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="space-y-2">
        <Button
          onClick={() => handleCreateSale(false)}
          disabled={loading || selectedItems.length === 0}
          className="w-full"
        >
          Создать продажу
        </Button>
        <Button
          onClick={() => handleCreateSale(true)}
          disabled={loading || selectedItems.length === 0}
          variant="secondary"
          className="w-full"
        >
          Создать и провести
        </Button>
      </div>
    </div>
  );
}

