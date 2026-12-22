import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  console.log("Đang khởi tạo dữ liệu mẫu cho hệ thống GiaDungViet.vn...");

  const categoriesData = [
    { slug: "noichien", name: "Nồi chiên không dầu", description: "Công nghệ Rapid Air giảm 80% dầu mỡ", sortOrder: 1 },
    { slug: "robot", name: "Robot hút bụi lau nhà", description: "Điều hướng Laser DToF tự động giặt giẻ", sortOrder: 2 },
    { slug: "bep", name: "Bếp từ & Nồi cơm", description: "Bếp từ công suất lớn & nồi cơm cao tần IH", sortOrder: 3 },
    { slug: "loc", name: "Máy lọc nước & Không khí", description: "Màng lọc RO Hydrogen & HEPA PM2.5", sortOrder: 4 },
    { slug: "giat", name: "Máy giặt sấy Inverter", description: "Động cơ truyền động trực tiếp AI DD", sortOrder: 5 },
  ];

  const categories = {};
  for (const cat of categoriesData) {
    const record = await prisma.category.upsert({
      where: { slug: cat.slug },
      update: cat,
      create: cat,
    });
    categories[cat.slug] = record;
  }

  const productsData = [
    {
      slug: "noi-chien-khong-dau-philips-hd9252-90",
      model: "HD9252-90",
      name: "Nồi chiên không dầu Philips HD9252/90 Rapid Air 4.1L",
      brand: "Philips",
      price: 1890000,
      oldPrice: 2590000,
      discount: 27,
      stock: 16,
      soldCount: 84,
      stars: 4.8,
      reviews: 1420,
      image: "/products/hd9252-90.jpg",
      description:
        "Nồi chiên không dầu Philips HD9252/90 sử dụng công nghệ Rapid Air độc quyền tạo luồng khí nóng xoáy đều 360 độ, giúp thực phẩm giòn rụm bên ngoài, mềm ẩm bên trong mà giảm đến 90% lượng dầu mỡ dư thừa. Màn hình cảm ứng 7 chế độ cài đặt sẵn tiện lợi cho gia đình.",
      tags: JSON.stringify(["Bán chạy #1", "Trả góp 0%", "Rapid Air"]),
      power: "1400W",
      capacity: "4.1 Lít (0.8kg thực phẩm)",
      noise: "58 dB",
      material: "Lòng nồi chống dính QuickClean",
      inverter: false,
      warrantyMonths: 24,
      isFlashSale: true,
      isFeatured: true,
      categoryId: categories.noichien.id,
    },
    {
      slug: "robot-hut-bui-ecovacs-deebot-t9-aivi",
      model: "T9-AIVI-2026",
      name: "Robot hút bụi lau nhà Ecovacs Deebot T9 AIVI Tự Giặt Giẻ",
      brand: "Ecovacs",
      price: 6990000,
      oldPrice: 9990000,
      discount: 30,
      stock: 14,
      soldCount: 46,
      stars: 4.9,
      reviews: 890,
      image: "/products/t9-aivi.jpg",
      description:
        "Robot hút bụi lau nhà cao cấp Ecovacs Deebot T9 AIVI tích hợp trí tuệ nhân tạo nhận diện vật cản nhỏ như dây điện, tất chân; lực hút 3000Pa kết hợp công nghệ lau rung OZMO Pro 480 lần/phút giúp đánh bay vết bẩn cứng đầu và lập bản đồ 3D đa tầng.",
      tags: JSON.stringify(["Laser DToF", "Camera AIVI 2.0", "Lau rung OZMO"]),
      power: "50W (Lực hút 3000Pa)",
      capacity: "Hộp bụi 420ml / Hộp nước 240ml",
      noise: "65 dB",
      material: "Nhựa ABS cao cấp chống va đập",
      inverter: true,
      warrantyMonths: 24,
      isFlashSale: true,
      isFeatured: true,
      categoryId: categories.robot.id,
    },
    {
      slug: "noi-com-dien-cao-tan-bluestone-rcb-5936",
      model: "RCB-5936-IH",
      name: "Nồi cơm điện cao tần IH BlueStone RCB-5936 1.5L Lòng Niêu",
      brand: "BlueStone",
      price: 790000,
      oldPrice: 1450000,
      discount: 45,
      stock: 28,
      soldCount: 92,
      stars: 4.7,
      reviews: 2150,
      image: "/products/rcb-5936.jpg",
      description:
        "Nồi cơm điện tử BlueStone RCB-5936 dung tích 1.5L đáp ứng bữa ăn cho 3-5 người. Lòng nồi dạng niêu dày 2mm phủ chống dính Ceramic giúp hạt cơm dẻo thơm đồng đều, tích hợp 11 chương trình nấu tự động và giữ ấm đến 24 giờ.",
      tags: JSON.stringify(["Gia nhiệt IH", "Lòng niêu 2mm", "11 chế độ"]),
      power: "860W",
      capacity: "1.5 Lít (Phù hợp 3-5 người)",
      noise: "Dưới 40 dB",
      material: "Hợp kim nhôm tráng men Ceramic",
      inverter: true,
      warrantyMonths: 24,
      isFlashSale: true,
      isFeatured: true,
      categoryId: categories.bep.id,
    },
    {
      slug: "may-loc-khong-khi-xiaomi-smart-air-purifier-4-pro",
      model: "BHR5056EU",
      name: "Máy lọc không khí Xiaomi Smart Air Purifier 4 Pro OLED",
      brand: "Xiaomi",
      price: 2990000,
      oldPrice: 3990000,
      discount: 25,
      stock: 12,
      soldCount: 68,
      stars: 4.8,
      reviews: 620,
      image: "/products/xiaomi-4pro.jpg",
      description:
        "Máy lọc không khí Xiaomi Smart Air Purifier 4 Pro trang bị bộ lọc HEPA 3 trong 1 loại bỏ 99.97% bụi mịn PM2.5, phấn hoa và mùi hôi khó chịu. Công suất CADR 500m³/h phù hợp phòng rộng tới 60m², điều khiển từ xa qua ứng dụng Mi Home.",
      tags: JSON.stringify(["Lọc bụi PM2.5", "Ion âm khử khuẩn", "Phủ 60m²"]),
      power: "50W",
      capacity: "CADR 500m³/h (Diện tích 35 - 60m²)",
      noise: "33.7 - 65 dB",
      material: "Bộ lọc HEPA 3 lớp thế hệ mới",
      inverter: true,
      warrantyMonths: 18,
      isFlashSale: true,
      isFeatured: true,
      categoryId: categories.loc.id,
    },
    {
      slug: "bep-tu-don-sunhouse-shd6868",
      model: "SHD6868",
      name: "Bếp từ đơn Sunhouse SHD6868 Cảm ứng kính Ceramic chịu lực",
      brand: "Sunhouse",
      price: 850000,
      oldPrice: 1200000,
      discount: 29,
      stock: 40,
      soldCount: 110,
      stars: 4.6,
      reviews: 1780,
      image: "/products/shd6868.jpg",
      description:
        "Bếp từ đơn Sunhouse SHD6868 sở hữu mặt kính Ceramic siêu bền chịu nhiệt lên tới 700 độ C, mâm từ bằng đồng nguyên chất gia nhiệt cực nhanh ở công suất 2000W. Tích hợp khóa an toàn trẻ em và tự ngắt khi quá nhiệt.",
      tags: JSON.stringify(["Mặt kính Ceramic", "Khóa trẻ em", "Hẹn giờ"]),
      power: "2000W",
      capacity: "Nấu nhanh mâm từ đồng nguyên chất",
      noise: "48 dB",
      material: "Mặt kính Ceramic chịu nhiệt 700°C",
      inverter: false,
      warrantyMonths: 12,
      isFlashSale: false,
      isFeatured: true,
      categoryId: categories.bep.id,
    },
    {
      slug: "may-loc-nuoc-ro-kangaroo-kg100hp",
      model: "KG100HP-10L",
      name: "Máy lọc nước RO Kangaroo KG100HP 10 lõi Hydrogen Ion Kiềm",
      brand: "Kangaroo",
      price: 5490000,
      oldPrice: 7190000,
      discount: 23,
      stock: 16,
      soldCount: 34,
      stars: 4.9,
      reviews: 540,
      image: "/products/kg100hp.jpg",
      description:
        "Máy lọc nước RO Kangaroo KG100HP trang bị hệ thống 10 lõi lọc kết hợp màng RO Vortex tiết kiệm đến 75% nước thải và tạo nước giàu Hydrogen giúp trung hòa axit dư, tốt cho sức khỏe cả gia đình.",
      tags: JSON.stringify(["Hydrogen Kiềm", "Màng RO Vortex", "Bơm hút sâu"]),
      power: "35W",
      capacity: "Công suất lọc 20L/giờ, bình chứa 8L",
      noise: "Không ồn",
      material: "Vỏ tủ kính cường lực tràn viền",
      inverter: false,
      warrantyMonths: 24,
      isFlashSale: false,
      isFeatured: true,
      categoryId: categories.loc.id,
    },
    {
      slug: "noi-chien-khong-dau-tefal-ey201d",
      model: "EY201D15",
      name: "Nồi chiên không dầu Tefal Easy Fry EY201D 4.2L Thép Không Gỉ",
      brand: "Tefal",
      price: 2290000,
      oldPrice: 3290000,
      discount: 30,
      stock: 18,
      soldCount: 52,
      stars: 4.8,
      reviews: 738,
      image: "/products/ey201d.jpg",
      description:
        "Nồi chiên không dầu Tefal Easy Fry EY201D đến từ Pháp với vỏ ngoài bằng thép không gỉ sang trọng, dung tích 4.2 Lít chiên được gà nguyên con. Thiết kế núm vặn cơ học siêu bền bỉ, dễ sử dụng cho mọi lứa tuổi.",
      tags: JSON.stringify(["Vỏ thép Inox", "Núm xoay cơ bền bỉ", "4.2 Lít"]),
      power: "1500W",
      capacity: "4.2 Lít (1.2kg khoai/gà nguyên con)",
      noise: "55 dB",
      material: "Thân vỏ Inox cao cấp chống bám vân tay",
      inverter: false,
      warrantyMonths: 24,
      isFlashSale: false,
      isFeatured: true,
      categoryId: categories.noichien.id,
    },
    {
      slug: "may-giat-say-inverter-lg-fv1450h2b",
      model: "FV1450H2B",
      name: "Máy giặt sấy Inverter LG AI DD 10.5kg/7kg Giặt hơi nước TurboWash",
      brand: "LG",
      price: 8890000,
      oldPrice: 12490000,
      discount: 28,
      stock: 8,
      soldCount: 22,
      stars: 5.0,
      reviews: 1102,
      image: "/products/fv1450h2b.jpg",
      description:
        "Máy giặt sấy 2 trong 1 LG AI DD 10.5kg giặt / 7kg sấy tích hợp cảm biến AI DD nhận diện chất liệu vải bảo vệ sợi vải tốt hơn 18%, công nghệ TurboWash 360 giặt sạch chỉ trong 39 phút cùng hơi nước diệt khuẩn Steam+.",
      tags: JSON.stringify(["Trí tuệ nhân tạo AI DD", "Giặt sấy 2 trong 1", "Hơi nước Steam+"]),
      power: "2100W",
      capacity: "Giặt 10.5kg / Sấy 7.0kg",
      noise: "52 dB khi vắt 1400 vòng/phút",
      material: "Lồng giặt thép không gỉ kháng khuẩn",
      inverter: true,
      warrantyMonths: 24,
      isFlashSale: false,
      isFeatured: true,
      categoryId: categories.giat.id,
    },
  ];

  const products = {};
  for (const prod of productsData) {
    const record = await prisma.product.upsert({
      where: { model: prod.model },
      update: prod,
      create: prod,
    });
    products[prod.model] = record;
  }

  const adminUser = await prisma.user.upsert({
    where: { phone: "0982175968" },
    update: { name: "Tăng Lê Duy Long", role: "admin" },
    create: {
      phone: "0982175968",
      name: "Tăng Lê Duy Long",
      role: "admin",
      address: "Quận 1, TP. Hồ Chí Minh",
    },
  });

  const customer1 = await prisma.user.upsert({
    where: { phone: "0982000142" },
    update: { name: "Nguyễn Văn Minh" },
    create: {
      phone: "0982000142",
      name: "Nguyễn Văn Minh",
      role: "customer",
      address: "Quận 7, TP. Hồ Chí Minh",
    },
  });

  const customer2 = await prisma.user.upsert({
    where: { phone: "0914000990" },
    update: { name: "Trần Thị Lan" },
    create: {
      phone: "0914000990",
      name: "Trần Thị Lan",
      role: "customer",
      address: "Quận Bình Thạnh, TP. Hồ Chí Minh",
    },
  });

  const existingOrder1 = await prisma.order.findUnique({ where: { orderCode: "GD-8921" } });
  let order1 = existingOrder1;
  if (!order1) {
    const robot = products["T9-AIVI-2026"];
    order1 = await prisma.order.create({
      data: {
        orderCode: "GD-8921",
        userId: customer1.id,
        customerName: "Nguyễn Văn Minh",
        customerPhone: "0982000142",
        shippingAddr: "123 Nguyễn Thị Thập, Tân Phong",
        city: "TP. Hồ Chí Minh",
        district: "Quận 7",
        paymentMethod: "VIETQR",
        paymentStatus: "PAID",
        orderStatus: "COMPLETED",
        subtotal: robot.price,
        shippingFee: 0,
        totalAmount: robot.price,
        vietqrRef: "GDSTORE8921",
        items: {
          create: [
            {
              productId: robot.id,
              productName: robot.name,
              productModel: robot.model,
              productBrand: robot.brand,
              productImage: robot.image,
              unitPrice: robot.price,
              quantity: 1,
              warrantyMonths: robot.warrantyMonths,
            },
          ],
        },
      },
    });
  }

  const existingOrder2 = await prisma.order.findUnique({ where: { orderCode: "GD-8920" } });
  let order2 = existingOrder2;
  if (!order2) {
    const fryer = products["HD9252-90"];
    order2 = await prisma.order.create({
      data: {
        orderCode: "GD-8920",
        userId: customer2.id,
        customerName: "Trần Thị Lan",
        customerPhone: "0914000990",
        shippingAddr: "45 Điện Biên Phủ, Phường 15",
        city: "TP. Hồ Chí Minh",
        district: "Quận Bình Thạnh",
        paymentMethod: "COD",
        paymentStatus: "PENDING",
        orderStatus: "SHIPPING",
        subtotal: fryer.price,
        shippingFee: 0,
        totalAmount: fryer.price,
        vietqrRef: "GDSTORE8920",
        items: {
          create: [
            {
              productId: fryer.id,
              productName: fryer.name,
              productModel: fryer.model,
              productBrand: fryer.brand,
              productImage: fryer.image,
              unitPrice: fryer.price,
              quantity: 1,
              warrantyMonths: fryer.warrantyMonths,
            },
          ],
        },
      },
    });
  }

  const existingOrder3 = await prisma.order.findUnique({ where: { orderCode: "GD-8919" } });
  if (!existingOrder3) {
    const purifier = products["BHR5056EU"];
    await prisma.order.create({
      data: {
        orderCode: "GD-8919",
        userId: adminUser.id,
        customerName: "Tăng Lê Duy Long",
        customerPhone: "0982175968",
        shippingAddr: "88 Lê Lợi, Bến Nghé",
        city: "TP. Hồ Chí Minh",
        district: "Quận 1",
        paymentMethod: "VIETQR",
        paymentStatus: "PAID",
        orderStatus: "PENDING",
        subtotal: purifier.price,
        shippingFee: 0,
        totalAmount: purifier.price,
        vietqrRef: "GDSTORE8919",
        items: {
          create: [
            {
              productId: purifier.id,
              productName: purifier.name,
              productModel: purifier.model,
              productBrand: purifier.brand,
              productImage: purifier.image,
              unitPrice: purifier.price,
              quantity: 1,
              warrantyMonths: purifier.warrantyMonths,
            },
          ],
        },
      },
    });
  }

  const activatedAt = new Date("2026-11-15T09:00:00Z");
  const expires24 = new Date("2028-11-15T09:00:00Z");
  const expires18 = new Date("2028-05-15T09:00:00Z");

  const warranty1 = await prisma.warranty.upsert({
    where: { serialNumber: "SN-88921-T9" },
    update: {},
    create: {
      serialNumber: "SN-88921-T9",
      warrantyCode: "BH-88921",
      orderId: order1.id,
      productId: products["T9-AIVI-2026"].id,
      userId: customer1.id,
      productName: products["T9-AIVI-2026"].name,
      productModel: "T9-AIVI-2026",
      customerName: "Nguyễn Văn Minh",
      customerPhone: "0982000142",
      activatedAt,
      expiresAt: expires24,
      durationMonths: 24,
      status: "ACTIVE",
    },
  });

  await prisma.warranty.upsert({
    where: { serialNumber: "SN-44120-HD" },
    update: {},
    create: {
      serialNumber: "SN-44120-HD",
      warrantyCode: "BH-44120",
      orderId: order2.id,
      productId: products["HD9252-90"].id,
      userId: customer2.id,
      productName: products["HD9252-90"].name,
      productModel: "HD9252-90",
      customerName: "Trần Thị Lan",
      customerPhone: "0914000990",
      activatedAt,
      expiresAt: expires24,
      durationMonths: 24,
      status: "ACTIVE",
    },
  });

  const warranty3 = await prisma.warranty.upsert({
    where: { serialNumber: "SN-12903-AP4" },
    update: {},
    create: {
      serialNumber: "SN-12903-AP4",
      warrantyCode: "BH-12903",
      productId: products["BHR5056EU"].id,
      userId: adminUser.id,
      productName: products["BHR5056EU"].name,
      productModel: "BHR5056EU",
      customerName: "Tăng Lê Duy Long",
      customerPhone: "0982175968",
      activatedAt,
      expiresAt: expires18,
      durationMonths: 18,
      status: "REPAIRING",
    },
  });

  await prisma.warrantyClaim.upsert({
    where: { claimCode: "YC-2026-001" },
    update: {},
    create: {
      claimCode: "YC-2026-001",
      warrantyId: warranty3.id,
      customerPhone: "0982175968",
      issueDesc: "Cảm biến bụi PM2.5 hiển thị chậm khi thay đổi môi trường phòng.",
      status: "IN_PROGRESS",
      technicianNote: "Đã tiếp nhận máy tại trạm Quận 1, đang hiệu chuẩn cảm biến laser.",
    },
  });

  await prisma.warrantyClaim.upsert({
    where: { claimCode: "YC-2026-002" },
    update: {},
    create: {
      claimCode: "YC-2026-002",
      warrantyId: warranty1.id,
      customerPhone: "0982000142",
      issueDesc: "Kiểm tra định kỳ chổi cạnh và cập nhật firmware bản đồ.",
      status: "RESOLVED",
      technicianNote: "Đã vệ sinh chổi cạnh miễn phí theo chính sách bảo hành VIP.",
    },
  });

  console.log("Khởi tạo dữ liệu thành công!");
}

main()
  .catch((err) => {
    console.error("Lỗi khi seed dữ liệu:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
