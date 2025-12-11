import { NextRequest, NextResponse } from 'next/server';

const API_BASE_URL = 'https://app.tablecrm.com/api/v1';

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const endpoint = searchParams.get('endpoint');
  const token = searchParams.get('token');

  if (!endpoint || !token) {
    return NextResponse.json(
      { error: 'Missing endpoint or token' },
      { status: 400 }
    );
  }

  try {
    // Build query params
    const params = new URLSearchParams();
    params.append('token', token);
    
    // Copy all other params
    searchParams.forEach((value, key) => {
      if (key !== 'endpoint' && key !== 'token') {
        params.append(key, value);
      }
    });

    const url = `${API_BASE_URL}${endpoint}?${params.toString()}`;
    
    const response = await fetch(url, {
      method: 'GET',
      headers: {
        'Accept': 'application/json',
      },
      cache: 'no-store',
    });

    if (!response.ok) {
      let errorText = await response.text();
      // Try to parse the error as JSON first
      try {
        const errorJson = JSON.parse(errorText);
        // If it's already an object, return it directly
        return NextResponse.json(
          errorJson,
          { status: response.status }
        );
      } catch {
        // If not JSON, return as text
        return NextResponse.json(
          { error: errorText },
          { status: response.status }
        );
      }
    }

    const data = await response.json();
    return NextResponse.json(data);
  } catch (error) {
    console.error('Proxy GET error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch from API' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const endpoint = searchParams.get('endpoint');
  const token = searchParams.get('token');

  if (!endpoint || !token) {
    return NextResponse.json(
      { error: 'Missing endpoint or token' },
      { status: 400 }
    );
  }

  try {
    const body = await request.json();
    console.log('Proxy received body:', body);
    console.log('Proxy body type:', typeof body);
    console.log('Proxy body is array:', Array.isArray(body));
    
    const params = new URLSearchParams();
    params.append('token', token);
    
    const url = `${API_BASE_URL}${endpoint}?${params.toString()}`;
    
    const requestBody = JSON.stringify(body);
    console.log('Proxy sending to API:', url);
    console.log('Proxy request body:', requestBody);
    
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Accept': 'application/json',
        'Content-Type': 'application/json',
      },
      body: requestBody,
      cache: 'no-store',
    });

    if (!response.ok) {
      let errorText = await response.text();
      console.error('API Error Response:', errorText);
      // Try to parse the error as JSON first
      try {
        const errorJson = JSON.parse(errorText);
        // If it's already an object, return it directly
        return NextResponse.json(
          errorJson,
          { status: response.status }
        );
      } catch {
        // If not JSON, return as text
        return NextResponse.json(
          { error: errorText },
          { status: response.status }
        );
      }
    }

    const data = await response.json();
    return NextResponse.json(data);
  } catch (error) {
    console.error('Proxy POST error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch from API' },
      { status: 500 }
    );
  }
}

