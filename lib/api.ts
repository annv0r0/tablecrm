const API_BASE_URL = "https://app.tablecrm.com/api/v1";

export interface Contragent {
  id: number;
  name: string;
  phone?: string;
  [key: string]: any;
}

export interface Warehouse {
  id: number;
  name: string;
  [key: string]: any;
}

export interface Paybox {
  id: number;
  name: string;
  [key: string]: any;
}

export interface Organization {
  id: number;
  type?: string;
  short_name?: string;
  full_name?: string;
  work_name?: string;
  prefix?: string | null;
  inn?: string | null;
  kpp?: string | null;
  okved?: string | null;
  okved2?: string | null;
  okpo?: string | null;
  ogrn?: string | null;
  org_type?: string | null;
  tax_type?: string | null;
  tax_percent?: number | null;
  registration_date?: number;
  updated_at?: number;
  created_at?: number;
  // Computed field for display
  name?: string;
  [key: string]: any;
}

export interface PriceType {
  id: number;
  name: string;
  [key: string]: any;
}

export interface Nomenclature {
  id: number;
  name: string;
  price?: number;
  [key: string]: any;
}

export interface SaleItem {
  nomenclature_id: number;
  quantity: number;
  price?: number;
  discount?: number;
}

export interface CreateSalePayload {
  contragent_id?: number;
  warehouse_id?: number;
  paybox_id?: number;
  organization_id?: number;
  price_type_id?: number;
  items: SaleItem[];
  is_processed?: boolean;
}

export interface CreateSaleResponse {
  id?: number;
  [key: string]: any;
}

class TableCRMAPI {
  private token: string;

  constructor(token: string) {
    this.token = token;
  }

  private async fetchAPI<T>(
    endpoint: string,
    params?: Record<string, string | number | undefined>
  ): Promise<T> {
    const queryParams = new URLSearchParams({ token: this.token });
    
    if (params) {
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined && value !== null) {
          queryParams.append(key, String(value));
        }
      });
    }

    const response = await fetch(`${API_BASE_URL}${endpoint}?${queryParams.toString()}`);
    if (!response.ok) {
      throw new Error(`API Error: ${response.statusText}`);
    }
    return response.json();
  }

  async getContragents(params?: { name?: string; limit?: number; offset?: number }): Promise<Contragent[]> {
    const response = await this.fetchAPI<{ result: Contragent[] }>("/contragents", params);
    return response.result || [];
  }

  async searchContragentByPhone(phone: string): Promise<Contragent | null> {
    const normalizedPhone = phone.replace(/\D/g, "");
    const contragents = await this.getContragents({ limit: 1000 });
    return (
      contragents.find((c) => {
        const contragentPhone = c.phone?.replace(/\D/g, "");
        return contragentPhone === normalizedPhone;
      }) || null
    );
  }

  async getWarehouses(params?: { name?: string; limit?: number; offset?: number }): Promise<Warehouse[]> {
    const response = await this.fetchAPI<{ result: Warehouse[] }>("/warehouses", params);
    return response.result || [];
  }

  async getPayboxes(params?: { name?: string; limit?: number; offset?: number }): Promise<Paybox[]> {
    const response = await this.fetchAPI<{ result: Paybox[] }>("/payboxes", params);
    return response.result || [];
  }

  async getOrganizations(params?: { name?: string; limit?: number; offset?: number }): Promise<Organization[]> {
    const response = await this.fetchAPI<{ result: Organization[]; count?: number }>("/organizations", params);
    const organizations = response.result || [];
    // Map work_name or full_name to name for display
    return organizations.map((org) => ({
      ...org,
      name: org.work_name || org.full_name || org.short_name || `Organization #${org.id}`,
    }));
  }

  async getPriceTypes(params?: { name?: string; limit?: number; offset?: number }): Promise<PriceType[]> {
    const response = await this.fetchAPI<{ result: PriceType[] }>("/price_types", params);
    return response.result || [];
  }

  async getNomenclature(params?: { name?: string; limit?: number; offset?: number }): Promise<Nomenclature[]> {
    const response = await this.fetchAPI<{ result: Nomenclature[] }>("/nomenclature", params);
    return response.result || [];
  }

  async createSale(payload: CreateSalePayload): Promise<CreateSaleResponse> {
    const url = `${API_BASE_URL}/docs_sales/?token=${this.token}`;
    const requestBody = JSON.stringify(payload);
    
    console.log("POST Request URL:", url);
    console.log("POST Request Payload:", payload);
    console.log("POST Request Body (stringified):", requestBody);

    const response = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: requestBody,
    });

    console.log("POST Response Status:", response.status, response.statusText);

    if (!response.ok) {
      let errorMessage = `Failed to create sale: ${response.statusText}`;
      let errorDetails: any = null;
      
      try {
        const errorText = await response.text();
        console.error("POST Error Response (raw):", errorText);
        
        try {
          errorDetails = JSON.parse(errorText);
          console.error("POST Error Response (parsed):", errorDetails);
        } catch {
          // If not JSON, use as text
          errorDetails = errorText;
        }
        
        // Try to extract detailed error message
        if (errorDetails) {
          if (typeof errorDetails === 'object') {
            // Try to get a readable error message
            if (errorDetails.detail) {
              errorMessage = typeof errorDetails.detail === 'string' 
                ? errorDetails.detail 
                : JSON.stringify(errorDetails.detail);
            } else if (errorDetails.message) {
              errorMessage = typeof errorDetails.message === 'string'
                ? errorDetails.message
                : JSON.stringify(errorDetails.message);
            } else if (errorDetails.error) {
              errorMessage = typeof errorDetails.error === 'string'
                ? errorDetails.error
                : JSON.stringify(errorDetails.error);
            } else if (Array.isArray(errorDetails) && errorDetails.length > 0) {
              // Handle array of errors
              errorMessage = errorDetails.map((e: any) => 
                typeof e === 'string' ? e : (e.message || JSON.stringify(e))
              ).join(', ');
            } else {
              // Last resort: try to find any string property
              const stringProps = Object.values(errorDetails).filter(v => typeof v === 'string');
              errorMessage = stringProps.length > 0 
                ? stringProps.join(', ')
                : 'Ошибка валидации данных';
            }
            
            // If there are validation errors, include them
            if (errorDetails.errors && typeof errorDetails.errors === 'object') {
              const validationErrors = Object.entries(errorDetails.errors)
                .map(([key, value]: [string, any]) => {
                  if (Array.isArray(value)) {
                    return `${key}: ${value.join(', ')}`;
                  }
                  return `${key}: ${value}`;
                })
                .join('; ');
              if (validationErrors) {
                errorMessage = `${errorMessage} (${validationErrors})`;
              }
            }
          } else {
            errorMessage = String(errorDetails);
          }
        }
      } catch (err) {
        console.error("Error parsing error response:", err);
      }
      
      throw new Error(errorMessage);
    }

    const responseData = await response.json();
    console.log("POST Success Response:", responseData);
    return responseData;
  }
}

export default TableCRMAPI;

