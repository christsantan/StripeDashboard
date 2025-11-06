import type { Express } from "express";
import { createServer, type Server } from "http";
import Stripe from "stripe";

if (!process.env.STRIPE_SECRET_KEY) {
  throw new Error('Missing required Stripe secret: STRIPE_SECRET_KEY');
}

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY, {
  apiVersion: "2025-10-29.clover",
});

export async function registerRoutes(app: Express): Promise<Server> {
  // Dashboard metrics endpoint
  app.get("/api/metrics", async (req, res) => {
    try {
      const [paymentIntents, products, customers, balance] = await Promise.all([
        stripe.paymentIntents.list({ limit: 100 }),
        stripe.products.list({ limit: 100 }),
        stripe.customers.list({ limit: 100 }),
        stripe.balance.retrieve(),
      ]);

      const totalRevenue = paymentIntents.data
        .filter(pi => pi.status === 'succeeded')
        .reduce((sum, pi) => sum + pi.amount, 0);

      res.json({
        totalRevenue,
        paymentCount: paymentIntents.data.length,
        customerCount: customers.data.length,
        productCount: products.data.length,
      });
    } catch (error: any) {
      console.error('Error fetching metrics:', error);
      res.status(500).json({ message: "Error fetching metrics: " + error.message });
    }
  });

  // Payment intents endpoint
  app.get("/api/payments", async (req, res) => {
    try {
      const limit = Math.min(parseInt(req.query.limit as string) || 25, 100);
      const search = req.query.search as string;
      const startingAfter = req.query.starting_after as string;

      if (search) {
        // Fallback: fetch multiple pages and filter client-side since Stripe search has limitations
        const searchLower = search.toLowerCase();
        let allPayments: Stripe.PaymentIntent[] = [];
        let hasMore = true;
        let cursor: string | undefined = undefined;
        
        // Fetch up to 500 records to search through with expanded customer data
        while (allPayments.length < 500 && hasMore) {
          const params: Stripe.PaymentIntentListParams = {
            limit: 100,
            expand: ['data.customer'],
          };
          if (cursor) {
            params.starting_after = cursor;
          }
          
          const batch = await stripe.paymentIntents.list(params);
          allPayments = allPayments.concat(batch.data);
          hasMore = batch.has_more;
          if (batch.data.length > 0) {
            cursor = batch.data[batch.data.length - 1].id;
          }
        }
        
        const filteredData = allPayments.filter(pi => {
          // Search across ID, description, customer ID
          if (pi.id.toLowerCase().includes(searchLower)) return true;
          if (pi.description?.toLowerCase().includes(searchLower)) return true;
          
          // Search in receipt email
          if (pi.receipt_email?.toLowerCase().includes(searchLower)) return true;
          
          // Search in customer data (expanded)
          if (pi.customer && typeof pi.customer === 'object') {
            const customer = pi.customer as Stripe.Customer;
            if (customer.id?.toLowerCase().includes(searchLower)) return true;
            if (customer.email?.toLowerCase().includes(searchLower)) return true;
            if (customer.name?.toLowerCase().includes(searchLower)) return true;
          } else if (pi.customer && typeof pi.customer === 'string') {
            // Fallback for customer ID string
            if (pi.customer.toLowerCase().includes(searchLower)) return true;
          }
          
          // Search in metadata
          if (pi.metadata) {
            for (const value of Object.values(pi.metadata)) {
              if (value?.toLowerCase().includes(searchLower)) return true;
            }
          }
          
          return false;
        });
        
        // Handle pagination of filtered results
        const page = parseInt(startingAfter || '0');
        const startIdx = page * limit;
        const paginatedData = filteredData.slice(startIdx, startIdx + limit);
        const nextPage = (startIdx + limit < filteredData.length) ? (page + 1).toString() : null;
        
        res.json({
          data: paginatedData,
          total: filteredData.length,
          hasMore: nextPage !== null,
          nextPage: nextPage,
        });
      } else {
        // Regular list without search
        const params: Stripe.PaymentIntentListParams = {
          limit: limit,
        };

        if (startingAfter) {
          params.starting_after = startingAfter;
        }

        const paymentIntents = await stripe.paymentIntents.list(params);
        const lastId = paymentIntents.data.length > 0 ? paymentIntents.data[paymentIntents.data.length - 1].id : null;

        res.json({
          data: paymentIntents.data,
          total: paymentIntents.data.length,
          hasMore: paymentIntents.has_more,
          lastId: lastId,
        });
      }
    } catch (error: any) {
      console.error('Error fetching payment intents:', error);
      res.status(500).json({ message: "Error fetching payment intents: " + error.message });
    }
  });

  // Charges endpoint
  app.get("/api/charges", async (req, res) => {
    try {
      const limit = Math.min(parseInt(req.query.limit as string) || 25, 100);
      const search = req.query.search as string;
      const startingAfter = req.query.starting_after as string;

      if (search) {
        // Fallback: fetch multiple pages and filter client-side since Stripe search has limitations
        const searchLower = search.toLowerCase();
        let allCharges: Stripe.Charge[] = [];
        let hasMore = true;
        let cursor: string | undefined = undefined;
        
        // Fetch up to 500 records to search through with expanded customer data
        while (allCharges.length < 500 && hasMore) {
          const params: Stripe.ChargeListParams = {
            limit: 100,
            expand: ['data.customer'],
          };
          if (cursor) {
            params.starting_after = cursor;
          }
          
          const batch = await stripe.charges.list(params);
          allCharges = allCharges.concat(batch.data);
          hasMore = batch.has_more;
          if (batch.data.length > 0) {
            cursor = batch.data[batch.data.length - 1].id;
          }
        }
        
        const filteredData = allCharges.filter(charge => {
          // Search across ID, description, customer ID
          if (charge.id.toLowerCase().includes(searchLower)) return true;
          if (charge.description?.toLowerCase().includes(searchLower)) return true;
          
          // Search in receipt email
          if (charge.receipt_email?.toLowerCase().includes(searchLower)) return true;
          
          // Search in customer data (expanded)
          if (charge.customer && typeof charge.customer === 'object') {
            const customer = charge.customer as Stripe.Customer;
            if (customer.id?.toLowerCase().includes(searchLower)) return true;
            if (customer.email?.toLowerCase().includes(searchLower)) return true;
            if (customer.name?.toLowerCase().includes(searchLower)) return true;
          } else if (charge.customer && typeof charge.customer === 'string') {
            // Fallback for customer ID string
            if (charge.customer.toLowerCase().includes(searchLower)) return true;
          }
          
          // Search in billing details
          if (charge.billing_details?.email?.toLowerCase().includes(searchLower)) return true;
          if (charge.billing_details?.name?.toLowerCase().includes(searchLower)) return true;
          
          // Search in metadata
          if (charge.metadata) {
            for (const value of Object.values(charge.metadata)) {
              if (value?.toLowerCase().includes(searchLower)) return true;
            }
          }
          
          return false;
        });
        
        // Handle pagination of filtered results
        const page = parseInt(startingAfter || '0');
        const startIdx = page * limit;
        const paginatedData = filteredData.slice(startIdx, startIdx + limit);
        const nextPage = (startIdx + limit < filteredData.length) ? (page + 1).toString() : null;
        
        res.json({
          data: paginatedData,
          total: filteredData.length,
          hasMore: nextPage !== null,
          nextPage: nextPage,
        });
      } else {
        // Regular list without search
        const params: Stripe.ChargeListParams = {
          limit: limit,
        };

        if (startingAfter) {
          params.starting_after = startingAfter;
        }

        const charges = await stripe.charges.list(params);
        const lastId = charges.data.length > 0 ? charges.data[charges.data.length - 1].id : null;

        res.json({
          data: charges.data,
          total: charges.data.length,
          hasMore: charges.has_more,
          lastId: lastId,
        });
      }
    } catch (error: any) {
      console.error('Error fetching charges:', error);
      res.status(500).json({ message: "Error fetching charges: " + error.message });
    }
  });

  // Products endpoint
  app.get("/api/products", async (req, res) => {
    try {
      const search = req.query.search as string;

      const products = await stripe.products.list({ limit: 100 });

      let filteredData = products.data;
      if (search) {
        filteredData = filteredData.filter(product => 
          product.name.toLowerCase().includes(search.toLowerCase()) ||
          product.description?.toLowerCase().includes(search.toLowerCase())
        );
      }

      // Fetch prices for products that have a default_price
      const productsWithPrices = await Promise.all(
        filteredData.map(async (product) => {
          if (product.default_price) {
            try {
              const price = await stripe.prices.retrieve(product.default_price as string);
              return { ...product, price };
            } catch (error) {
              return product;
            }
          }
          return product;
        })
      );

      res.json(productsWithPrices);
    } catch (error: any) {
      console.error('Error fetching products:', error);
      res.status(500).json({ message: "Error fetching products: " + error.message });
    }
  });

  // Customers endpoint with enriched statistics
  app.get("/api/customers", async (req, res) => {
    try {
      const limit = Math.min(parseInt(req.query.limit as string) || 25, 100);
      const search = req.query.search as string;
      const startingAfter = req.query.starting_after as string;

      const params: Stripe.CustomerListParams = {
        limit: search ? 100 : limit,
      };

      if (startingAfter && !search) {
        params.starting_after = startingAfter;
      }

      let allCustomers: Stripe.Customer[] = [];
      
      if (search) {
        const searchLower = search.toLowerCase();
        let hasMore = true;
        let cursor: string | undefined = undefined;
        
        while (allCustomers.length < 500 && hasMore) {
          const searchParams: Stripe.CustomerListParams = {
            limit: 100,
          };
          if (cursor) {
            searchParams.starting_after = cursor;
          }
          
          const batch = await stripe.customers.list(searchParams);
          allCustomers = allCustomers.concat(batch.data);
          hasMore = batch.has_more;
          if (batch.data.length > 0) {
            cursor = batch.data[batch.data.length - 1].id;
          }
        }
        
        allCustomers = allCustomers.filter(customer => 
          customer.id.toLowerCase().includes(searchLower) ||
          customer.email?.toLowerCase().includes(searchLower) ||
          customer.name?.toLowerCase().includes(searchLower)
        );
      } else {
        const customers = await stripe.customers.list(params);
        allCustomers = customers.data;
      }

      const enrichedCustomers = await Promise.all(
        allCustomers.map(async (customer) => {
          try {
            const [charges, paymentIntents] = await Promise.all([
              stripe.charges.list({ customer: customer.id, limit: 100 }),
              stripe.paymentIntents.list({ customer: customer.id, limit: 100 })
            ]);

            const successfulCharges = charges.data.filter(c => c.paid && !c.refunded);
            const totalSpent = successfulCharges.reduce((sum, c) => sum + c.amount, 0);
            const totalRefunded = charges.data.reduce((sum, c) => sum + c.amount_refunded, 0);
            const paymentCount = paymentIntents.data.filter(pi => pi.status === 'succeeded').length;
            
            const latestPayment = successfulCharges.length > 0 
              ? Math.max(...successfulCharges.map(c => c.created))
              : null;

            return {
              ...customer,
              totalSpent,
              totalRefunded,
              paymentCount,
              latestPayment,
            };
          } catch (error) {
            return {
              ...customer,
              totalSpent: 0,
              totalRefunded: 0,
              paymentCount: 0,
              latestPayment: null,
            };
          }
        })
      );

      if (search) {
        const page = parseInt(startingAfter || '0');
        const startIdx = page * limit;
        const paginatedData = enrichedCustomers.slice(startIdx, startIdx + limit);
        const nextPage = (startIdx + limit < enrichedCustomers.length) ? (page + 1).toString() : null;
        
        res.json({
          data: paginatedData,
          total: enrichedCustomers.length,
          hasMore: nextPage !== null,
          nextPage: nextPage,
        });
      } else {
        const lastId = enrichedCustomers.length > 0 ? enrichedCustomers[enrichedCustomers.length - 1].id : null;
        res.json({
          data: enrichedCustomers,
          total: enrichedCustomers.length,
          hasMore: allCustomers.length >= limit,
          lastId: lastId,
        });
      }
    } catch (error: any) {
      console.error('Error fetching customers:', error);
      res.status(500).json({ message: "Error fetching customers: " + error.message });
    }
  });

  // Balance endpoint
  app.get("/api/balance", async (req, res) => {
    try {
      const balance = await stripe.balance.retrieve();
      res.json(balance);
    } catch (error: any) {
      console.error('Error fetching balance:', error);
      res.status(500).json({ message: "Error fetching balance: " + error.message });
    }
  });

  // Transactions endpoint (enriched charges)
  app.get("/api/transactions", async (req, res) => {
    try {
      const limit = Math.min(parseInt(req.query.limit as string) || 25, 100);
      const search = req.query.search as string;
      const startingAfter = req.query.starting_after as string;

      if (search) {
        const searchLower = search.toLowerCase();
        let allCharges: Stripe.Charge[] = [];
        let hasMore = true;
        let cursor: string | undefined = undefined;
        
        while (allCharges.length < 500 && hasMore) {
          const params: Stripe.ChargeListParams = {
            limit: 100,
            expand: ['data.customer', 'data.payment_method_details', 'data.refunds'],
          };
          if (cursor) {
            params.starting_after = cursor;
          }
          
          const batch = await stripe.charges.list(params);
          allCharges = allCharges.concat(batch.data);
          hasMore = batch.has_more;
          if (batch.data.length > 0) {
            cursor = batch.data[batch.data.length - 1].id;
          }
        }
        
        const filteredData = allCharges.filter(charge => {
          if (charge.id.toLowerCase().includes(searchLower)) return true;
          if (charge.description?.toLowerCase().includes(searchLower)) return true;
          if (charge.receipt_email?.toLowerCase().includes(searchLower)) return true;
          
          if (charge.customer && typeof charge.customer === 'object') {
            const customer = charge.customer as Stripe.Customer;
            if (customer.email?.toLowerCase().includes(searchLower)) return true;
            if (customer.name?.toLowerCase().includes(searchLower)) return true;
          }
          
          if (charge.billing_details?.email?.toLowerCase().includes(searchLower)) return true;
          if (charge.billing_details?.name?.toLowerCase().includes(searchLower)) return true;
          
          return false;
        });
        
        const page = parseInt(startingAfter || '0');
        const startIdx = page * limit;
        const paginatedData = filteredData.slice(startIdx, startIdx + limit);
        const nextPage = (startIdx + limit < filteredData.length) ? (page + 1).toString() : null;
        
        res.json({
          data: paginatedData,
          total: filteredData.length,
          hasMore: nextPage !== null,
          nextPage: nextPage,
        });
      } else {
        const params: Stripe.ChargeListParams = {
          limit: limit,
          expand: ['data.customer', 'data.payment_method_details', 'data.refunds'],
        };

        if (startingAfter) {
          params.starting_after = startingAfter;
        }

        const charges = await stripe.charges.list(params);
        const lastId = charges.data.length > 0 ? charges.data[charges.data.length - 1].id : null;

        res.json({
          data: charges.data,
          total: charges.data.length,
          hasMore: charges.has_more,
          lastId: lastId,
        });
      }
    } catch (error: any) {
      console.error('Error fetching transactions:', error);
      res.status(500).json({ message: "Error fetching transactions: " + error.message });
    }
  });

  // Checkout Sessions endpoint
  app.get("/api/checkout-sessions", async (req, res) => {
    try {
      const limit = Math.min(parseInt(req.query.limit as string) || 25, 100);
      const search = req.query.search as string;
      const startingAfter = req.query.starting_after as string;

      if (search) {
        const searchLower = search.toLowerCase();
        let allSessions: Stripe.Checkout.Session[] = [];
        let hasMore = true;
        let cursor: string | undefined = undefined;
        
        while (allSessions.length < 500 && hasMore) {
          const params: Stripe.Checkout.SessionListParams = {
            limit: 100,
            expand: ['data.customer', 'data.payment_intent'],
          };
          if (cursor) {
            params.starting_after = cursor;
          }
          
          const batch = await stripe.checkout.sessions.list(params);
          allSessions = allSessions.concat(batch.data);
          hasMore = batch.has_more;
          if (batch.data.length > 0) {
            cursor = batch.data[batch.data.length - 1].id;
          }
        }
        
        const filteredData = allSessions.filter(session => {
          if (session.id.toLowerCase().includes(searchLower)) return true;
          if (session.customer_details?.email?.toLowerCase().includes(searchLower)) return true;
          if (session.customer_details?.name?.toLowerCase().includes(searchLower)) return true;
          
          if (session.customer && typeof session.customer === 'object') {
            const customer = session.customer as Stripe.Customer;
            if (customer.id?.toLowerCase().includes(searchLower)) return true;
            if (customer.email?.toLowerCase().includes(searchLower)) return true;
            if (customer.name?.toLowerCase().includes(searchLower)) return true;
          }
          
          if (session.metadata) {
            for (const value of Object.values(session.metadata)) {
              if (value?.toLowerCase().includes(searchLower)) return true;
            }
          }
          
          return false;
        });
        
        const page = parseInt(startingAfter || '0');
        const startIdx = page * limit;
        const paginatedData = filteredData.slice(startIdx, startIdx + limit);
        const nextPage = (startIdx + limit < filteredData.length) ? (page + 1).toString() : null;
        
        res.json({
          data: paginatedData,
          total: filteredData.length,
          hasMore: nextPage !== null,
          nextPage: nextPage,
        });
      } else {
        const params: Stripe.Checkout.SessionListParams = {
          limit: limit,
          expand: ['data.customer', 'data.payment_intent'],
        };

        if (startingAfter) {
          params.starting_after = startingAfter;
        }

        const sessions = await stripe.checkout.sessions.list(params);
        const lastId = sessions.data.length > 0 ? sessions.data[sessions.data.length - 1].id : null;

        res.json({
          data: sessions.data,
          total: sessions.data.length,
          hasMore: sessions.has_more,
          lastId: lastId,
        });
      }
    } catch (error: any) {
      console.error('Error fetching checkout sessions:', error);
      res.status(500).json({ message: "Error fetching checkout sessions: " + error.message });
    }
  });

  const httpServer = createServer(app);

  return httpServer;
}
