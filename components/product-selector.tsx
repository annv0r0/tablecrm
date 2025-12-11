"use client";

import { useState, useEffect, useRef } from "react";
import type { Nomenclature, SaleItem } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { X } from "lucide-react";

interface ProductSelectorProps {
  nomenclature: Nomenclature[];
  selectedItems: SaleItem[];
  onItemsChange: (items: SaleItem[]) => void;
  priceTypeId?: number;
}

export function ProductSelector({
  nomenclature,
  selectedItems,
  onItemsChange,
  priceTypeId,
}: ProductSelectorProps) {
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [showSuggestions, setShowSuggestions] = useState(false);
  const suggestionsRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        suggestionsRef.current &&
        !suggestionsRef.current.contains(event.target as Node) &&
        inputRef.current &&
        !inputRef.current.contains(event.target as Node)
      ) {
        setShowSuggestions(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);


  const handleRemoveItem = (index: number) => {
    const updated = selectedItems.filter((_, i) => i !== index);
    onItemsChange(updated);
  };

  const handleUpdateQuantity = (index: number, newQuantity: string) => {
    const qty = parseFloat(newQuantity) || 0;
    if (qty <= 0) {
      handleRemoveItem(index);
      return;
    }
    const updated = [...selectedItems];
    updated[index].quantity = qty;
    onItemsChange(updated);
  };

  const handleUpdatePrice = (index: number, newPrice: string) => {
    const price = parseFloat(newPrice) || undefined;
    const updated = [...selectedItems];
    updated[index].price = price;
    onItemsChange(updated);
  };

  const getProductName = (id: number) => {
    return nomenclature.find((n) => n.id === id)?.name || `Товар #${id}`;
  };

  // Filter products - show all when empty (limited), filter when typing
  const filteredProducts = nomenclature.filter((item) => {
    if (!searchQuery.trim()) {
      return true; // Show all when empty (will be limited in display)
    }
    if (searchQuery.trim().length < 2) {
      return false; // Require at least 2 characters
    }
    return item.name.toLowerCase().includes(searchQuery.toLowerCase());
  });

  const handleAddProductClick = (productId: number) => {
    const product = nomenclature.find((n) => n.id === productId);
    if (!product) return;

    const qty = 1; // Default quantity is 1
    const existingIndex = selectedItems.findIndex(
      (item) => item.nomenclature_id === productId
    );

    if (existingIndex >= 0) {
      // Update quantity
      const updated = [...selectedItems];
      updated[existingIndex].quantity += qty;
      onItemsChange(updated);
    } else {
      // Add new item
      const newItem: SaleItem = {
        nomenclature_id: productId,
        quantity: qty,
        price: product.price,
      };
      onItemsChange([...selectedItems, newItem]);
    }

    setSearchQuery("");
    setShowSuggestions(false);
  };

  return (
    <div className="space-y-4">
      <div className="relative">
        <Input
          ref={inputRef}
          type="text"
          placeholder="Введите название"
          value={searchQuery}
          onChange={(e) => {
            setSearchQuery(e.target.value);
            setShowSuggestions(true);
          }}
          onFocus={() => {
            if (nomenclature.length > 0) {
              setShowSuggestions(true);
            }
          }}
          onKeyDown={(e) => {
            if (e.key === "Escape") {
              setShowSuggestions(false);
            }
          }}
        />
        {showSuggestions && (
          <div
            ref={suggestionsRef}
            className="absolute z-50 w-full mt-1 bg-white border rounded-md shadow-lg max-h-60 overflow-auto"
          >
            {searchQuery.trim().length > 0 && searchQuery.trim().length < 2 ? (
              <div className="px-3 py-4 text-sm text-muted-foreground text-center">
                Введите хотя бы 2 символа для поиска
              </div>
            ) : filteredProducts.length > 0 ? (
              (searchQuery.trim() ? filteredProducts : filteredProducts.slice(0, 20)).map((item) => (
                <div
                  key={item.id}
                  className="px-3 py-2 flex items-center justify-between hover:bg-accent"
                >
                  <div className="flex-1 min-w-0">
                    <p className="text-sm truncate">{item.name}</p>
                    {item.price && (
                      <p className="text-xs text-muted-foreground">{item.price} ₽</p>
                    )}
                  </div>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleAddProductClick(item.id);
                    }}
                    className="ml-2 shrink-0"
                  >
                    Добавить
                  </Button>
                </div>
              ))
            ) : searchQuery.trim().length >= 2 ? (
              <div className="px-3 py-4 text-sm text-muted-foreground text-center">
                Товары не найдены
              </div>
            ) : null}
          </div>
        )}
      </div>

      {selectedItems.length > 0 && (
        <div className="space-y-2">
          {selectedItems.map((item, index) => {
            const product = nomenclature.find((n) => n.id === item.nomenclature_id);
            return (
              <div key={index} className="p-4 bg-white border rounded-md">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1">
                    <p className="font-medium">{getProductName(item.nomenclature_id)}</p>
                    {item.price && (
                      <p className="text-sm text-muted-foreground mt-1">
                        {item.price} ₽
                      </p>
                    )}
                    <div className="flex items-center gap-3 mt-3">
                      <div className="flex items-center gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            const newQty = Math.max(0.01, item.quantity - 1);
                            handleUpdateQuantity(index, newQty.toString());
                          }}
                          className="h-8 w-8 p-0"
                        >
                          -
                        </Button>
                        <Input
                          type="number"
                          value={item.quantity}
                          onChange={(e) => handleUpdateQuantity(index, e.target.value)}
                          min="0.01"
                          step="0.01"
                          className="h-8 w-20 text-center"
                        />
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            handleUpdateQuantity(index, (item.quantity + 1).toString());
                          }}
                          className="h-8 w-8 p-0"
                        >
                          +
                        </Button>
                      </div>
                      {item.price && (
                        <p className="text-sm font-medium">
                          Сумма: {(item.quantity * item.price).toFixed(2)} ₽
                        </p>
                      )}
                    </div>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => handleRemoveItem(index)}
                    className="h-8 w-8 shrink-0"
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

