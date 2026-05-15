import React, { useEffect, useState } from 'react';
import axios from 'axios';
const apiUrl = import.meta.env.VITE_API_URL;
type Product = {
  Id: string;
  Name: string;
  Price: number;
  Quantity: number;
  Category: string;
  Description: string | null;
  IsActive: boolean;
  CreatedAt: string;
  UpdatedAt: string;
};

const ProductList: React.FC = () => {
  const [products, setProducts] = useState<Product[]>([]);

  useEffect(() => {
   axios.get(`${apiUrl}/api/products`)
      .then(res => setProducts(res.data))
      .catch(err => console.error('API Error:', err));
  }, []);

  return (
    <div className="p-4">
      <h2 className="text-2xl font-bold mb-4">Products</h2>
      <table className="w-full border border-gray-300">
        <thead>
          <tr className="bg-gray-100">
            <th className="border px-2 py-1">Name</th>
            <th className="border px-2 py-1">Category</th>
            <th className="border px-2 py-1">Price</th>
            <th className="border px-2 py-1">Quantity</th>
            <th className="border px-2 py-1">Status</th>
          </tr>
        </thead>
        <tbody>
          {products.map(p => (
            <tr key={p.Id}>
              <td className="border px-2 py-1">{p.Name}</td>
              <td className="border px-2 py-1">{p.Category}</td>
              <td className="border px-2 py-1">Rs. {p.Price}</td>
              <td className="border px-2 py-1">{p.Quantity}</td>
              <td className="border px-2 py-1">
                {p.IsActive ? 'Active' : 'Inactive'}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

export default ProductList;
