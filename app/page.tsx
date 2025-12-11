"use client";

import { useState, useEffect } from "react";
import { OrderForm } from "@/components/order-form";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";

export default function Home() {
  const [token, setToken] = useState<string>("");
  const [isAuthorized, setIsAuthorized] = useState<boolean>(false);

  useEffect(() => {
    // Load token from localStorage
    const savedToken = localStorage.getItem("tablecrm_token");
    if (savedToken) {
      setToken(savedToken);
      setIsAuthorized(true);
    }
  }, []);

  const handleAuthorize = () => {
    if (token.trim()) {
      localStorage.setItem("tablecrm_token", token);
      setIsAuthorized(true);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("tablecrm_token");
    setToken("");
    setIsAuthorized(false);
  };

  if (!isAuthorized) {
    return (
      <div className="min-h-screen bg-background p-4 flex items-center justify-center">
        <div className="w-full max-w-md space-y-4">
          <div className="space-y-2">
            <Label htmlFor="token">Токен</Label>
            <Input
              id="token"
              type="text"
              value={token}
              onChange={(e) => setToken(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  handleAuthorize();
                }
              }}
            />
          </div>
          <Button onClick={handleAuthorize} className="w-full">
            Продолжить
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background p-4">
      <div className="max-w-2xl mx-auto space-y-4">
        <div className="space-y-2">
          <Label htmlFor="token">Токен</Label>
          <Input
            id="token"
            type="text"
            value={token}
            onChange={(e) => {
              setToken(e.target.value);
              if (e.target.value.trim()) {
                localStorage.setItem("tablecrm_token", e.target.value);
              }
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                handleAuthorize();
              }
            }}
          />
        </div>
        <Button onClick={handleAuthorize} className="w-full">
          Продолжить
        </Button>
        <OrderForm token={token} />
      </div>
    </div>
  );
}

