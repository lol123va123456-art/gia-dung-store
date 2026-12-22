"use client";

import React, { useState } from "react";
import { Calculator, CheckCircle2, Scale, Truck } from "lucide-react";
import { useStore } from "@/src/lib/store";
import type { ProductDTO } from "@/src/lib/types";

interface CompareModalProps {
  open: boolean;
  onClose: () => void;
}

export function CompareModal({ open, onClose }: CompareModalProps) {
  const { compareList, clearCompare } = useStore();
  if (!open || compareList.length === 0) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div onClick={onClose} className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs" />
      <div className="relative bg-white rounded-lg shadow-2xl max-w-4xl w-full p-6 z-10 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between pb-3 border-b border-slate-200">
          <div className="flex items-center gap-2">
            <Scale className="w-5 h-5 text-[#d70018]" />
            <h3 className="font-bold text-sm text-slate-900">
              Bảng So Sánh Kỹ Thuật Chi Tiết ({compareList.length} thiết bị)
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-7 h-7 rounded-full bg-slate-100 text-slate-500 hover:text-slate-900 flex items-center justify-center text-xs"
          >
            ✕
          </button>
        </div>

        <div className="py-4 overflow-x-auto">
          <table className="w-full text-xs border-collapse">
            <thead>
              <tr className="border-b border-slate-200">
                <th className="py-2 px-3 text-left w-36 bg-slate-50 font-bold text-slate-600">
                  Tiêu chí so sánh
                </th>
                {compareList.map((item) => (
                  <th key={item.id} className="py-2 px-3 text-left w-64 align-top">
                    <div className="font-bold text-slate-900">{item.name}</div>
                    <div className="text-base font-black text-[#d70018] mt-1">
                      {item.price.toLocaleString("vi-VN")}₫
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              <tr>
                <td className="py-2 px-3 font-semibold bg-slate-50 text-slate-600">Hãng & Model</td>
                {compareList.map((item) => (
                  <td key={item.id} className="py-2 px-3">
                    <span className="font-bold">{item.brand}</span> ({item.model})
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-2 px-3 font-semibold bg-slate-50 text-slate-600">Công suất điện</td>
                {compareList.map((item) => (
                  <td key={item.id} className="py-2 px-3 font-bold text-blue-600">
                    {item.specs.power}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-2 px-3 font-semibold bg-slate-50 text-slate-600">Dung tích / Phạm vi</td>
                {compareList.map((item) => (
                  <td key={item.id} className="py-2 px-3">
                    {item.specs.capacity}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-2 px-3 font-semibold bg-slate-50 text-slate-600">Công nghệ Inverter</td>
                {compareList.map((item) => (
                  <td key={item.id} className="py-2 px-3">
                    {item.specs.inverter ? (
                      <span className="text-emerald-600 font-bold">✓ Có (Tiết kiệm điện)</span>
                    ) : (
                      <span className="text-slate-400">Không</span>
                    )}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-2 px-3 font-semibold bg-slate-50 text-slate-600">Độ ồn hoạt động</td>
                {compareList.map((item) => (
                  <td key={item.id} className="py-2 px-3">
                    {item.specs.noise}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-2 px-3 font-semibold bg-slate-50 text-slate-600">Chất liệu chính</td>
                {compareList.map((item) => (
                  <td key={item.id} className="py-2 px-3">
                    {item.specs.material}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-2 px-3 font-semibold bg-slate-50 text-slate-600">Bảo hành chính hãng</td>
                {compareList.map((item) => (
                  <td key={item.id} className="py-2 px-3 font-bold text-emerald-600">
                    {item.specs.warrantyMonths} Tháng
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>

        <div className="pt-3 border-t border-slate-200 flex justify-between items-center text-xs">
          <button
            type="button"
            onClick={() => {
              clearCompare();
              onClose();
            }}
            className="text-slate-500 hover:text-rose-600 font-medium"
          >
            Xóa tất cả mục so sánh
          </button>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 bg-slate-900 text-white rounded font-bold"
          >
            Đóng bảng so sánh
          </button>
        </div>
      </div>
    </div>
  );
}

interface InstallmentModalProps {
  product: ProductDTO | null;
  onClose: () => void;
}

export function InstallmentModal({ product, onClose }: InstallmentModalProps) {
  const { addToCart } = useStore();
  const [prepayPercent, setPrepayPercent] = useState(30);
  const [months, setMonths] = useState(6);

  if (!product) return null;

  const prepayAmount = Math.round((product.price * prepayPercent) / 100);
  const remainAmount = product.price - prepayAmount;
  const monthlyPayment = Math.round(remainAmount / months);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div onClick={onClose} className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs" />
      <div className="relative bg-white rounded-lg shadow-2xl max-w-md w-full p-6 z-10">
        <div className="flex items-center justify-between pb-3 border-b border-slate-200">
          <div className="flex items-center gap-2">
            <Calculator className="w-5 h-5 text-blue-600" />
            <h3 className="font-bold text-sm text-slate-900">Bảng Tính Trả Góp 0% Lãi Suất</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-7 h-7 rounded-full bg-slate-100 text-slate-500 hover:text-slate-900 flex items-center justify-center text-xs"
          >
            ✕
          </button>
        </div>

        <div className="py-4 space-y-4">
          <div className="bg-slate-50 p-3 rounded border border-slate-200 text-xs">
            <div className="font-bold text-slate-800">{product.name}</div>
            <div className="text-base font-black text-[#d70018] mt-1">
              Giá máy: {product.price.toLocaleString("vi-VN")}₫
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">
              Chọn tỷ lệ trả trước:
            </label>
            <div className="grid grid-cols-4 gap-2">
              {[0, 20, 30, 50].map((pct) => (
                <button
                  type="button"
                  key={pct}
                  onClick={() => setPrepayPercent(pct)}
                  className={`py-1.5 rounded text-xs font-bold border transition ${
                    prepayPercent === pct
                      ? "bg-blue-600 text-white border-blue-600"
                      : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"
                  }`}
                >
                  {pct}%
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">
              Chọn kỳ hạn thanh toán:
            </label>
            <div className="grid grid-cols-3 gap-2">
              {[3, 6, 12].map((m) => (
                <button
                  type="button"
                  key={m}
                  onClick={() => setMonths(m)}
                  className={`py-1.5 rounded text-xs font-bold border transition ${
                    months === m
                      ? "bg-blue-600 text-white border-blue-600"
                      : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"
                  }`}
                >
                  {m} Tháng
                </button>
              ))}
            </div>
          </div>

          <div className="bg-blue-50 border border-blue-200 rounded p-4 text-xs space-y-2">
            <div className="flex justify-between text-slate-600">
              <span>Số tiền trả trước ({prepayPercent}%):</span>
              <b className="text-slate-900">{prepayAmount.toLocaleString("vi-VN")}₫</b>
            </div>
            <div className="flex justify-between text-slate-600">
              <span>Số tiền còn lại vay góp:</span>
              <b className="text-slate-900">{remainAmount.toLocaleString("vi-VN")}₫</b>
            </div>
            <div className="flex justify-between text-slate-600">
              <span>Lãi suất tháng:</span>
              <b className="text-emerald-600 font-bold">0% cố định</b>
            </div>
            <div className="pt-2 border-t border-blue-200 flex justify-between items-center text-sm">
              <span className="font-bold text-slate-800">Góp mỗi tháng:</span>
              <span className="text-base font-black text-[#d70018]">
                {monthlyPayment.toLocaleString("vi-VN")}₫/tháng
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              addToCart(product, 1, true);
              onClose();
            }}
            className="w-full py-2.5 bg-[#d70018] hover:bg-[#b30014] text-white font-bold text-xs rounded transition"
          >
            Thêm vào giỏ & Đăng ký trả góp
          </button>
        </div>
      </div>
    </div>
  );
}

interface DeliveryModalProps {
  product: ProductDTO | null;
  onClose: () => void;
}

export function DeliveryModal({ product, onClose }: DeliveryModalProps) {
  const { selectedCity, setSelectedCity } = useStore();
  const [district, setDistrict] = useState("Quận 1");
  const [checked, setChecked] = useState(false);

  if (!product) return null;

  const isFree = product.price >= 500000 || district === "Quận 1";
  const resultText = isFree
    ? district === "Quận 1"
      ? "Miễn phí vận chuyển (Giao hỏa tốc 2 giờ)"
      : "Miễn phí vận chuyển toàn quốc (Đơn từ 500.000₫)"
    : "Phí giao 25.000₫ (Dự kiến nhận vào sáng mai)";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div onClick={onClose} className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs" />
      <div className="relative bg-white rounded-lg shadow-2xl max-w-md w-full p-6 z-10">
        <div className="flex items-center justify-between pb-3 border-b border-slate-200">
          <div className="flex items-center gap-2">
            <Truck className="w-5 h-5 text-emerald-600" />
            <h3 className="font-bold text-sm text-slate-900">Tính Phí & Thời Gian Giao Hàng</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-7 h-7 rounded-full bg-slate-100 text-slate-500 hover:text-slate-900 flex items-center justify-center text-xs"
          >
            ✕
          </button>
        </div>

        <div className="py-4 space-y-4 text-xs">
          <div>
            <span className="text-slate-400">Sản phẩm:</span>
            <div className="font-bold text-slate-800">{product.name}</div>
          </div>

          <div>
            <label className="block font-bold text-slate-700 mb-1">Khu vực nhận hàng:</label>
            <div className="grid grid-cols-2 gap-2">
              <select
                value={selectedCity}
                onChange={(e) => setSelectedCity(e.target.value)}
                className="border border-slate-200 rounded p-2 bg-white"
              >
                <option value="TP. Hồ Chí Minh">TP. Hồ Chí Minh</option>
                <option value="Hà Nội">Hà Nội</option>
                <option value="Đà Nẵng">Đà Nẵng</option>
                <option value="Bình Dương">Bình Dương</option>
              </select>

              <select
                value={district}
                onChange={(e) => setDistrict(e.target.value)}
                className="border border-slate-200 rounded p-2 bg-white"
              >
                <option value="Quận 1">Quận 1 / Hoàn Kiếm</option>
                <option value="Quận 7">Quận 7 / Cầu Giấy</option>
                <option value="Quận Bình Thạnh">Bình Thạnh / Đống Đa</option>
                <option value="Ngoại thành">Khu vực Huyện / Ngoại thành</option>
              </select>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setChecked(true)}
            className="w-full py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded transition"
          >
            Kiểm tra phí & Lịch giao
          </button>

          {checked && (
            <div className="bg-emerald-50 border border-emerald-200 p-3 rounded text-emerald-900 space-y-1">
              <div className="font-bold flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                {resultText}
              </div>
              <div className="text-[11px] text-emerald-700">
                Kỹ thuật viên hẹn giờ trước 30 phút, hỗ trợ khui hộp kiểm tra và hướng dẫn kích hoạt e-Warranty.
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
