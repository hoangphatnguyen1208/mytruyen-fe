import Link from "@/components/link"
import Image from "next/image"

export function Footer() {
    return (
        <footer className="border-t bg-background">
            <div className="container mx-auto px-4 py-8">
                <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
                    <div className="col-span-2 md:col-span-1">
                        <div className="flex items-center space-x-2 mb-4">
                            <Image
                                src="/favicon.ico"
                                alt="My Truyện Logo"
                                width={32}
                                height={32}
                                className="h-8 w-8"
                            />
                            <h3 className="text-lg font-bold">My Truyện</h3>
                        </div>
                        <p className="text-sm text-muted-foreground">
                            Nền tảng chia sẻ truyện chữ trực tuyến. Nội dung do
                            người dùng đóng góp.
                        </p>
                    </div>

                    <div>
                        <h3 className="text-base font-semibold mb-4">
                            Thể Loại
                        </h3>
                        <ul className="space-y-2 text-sm">
                            <li>
                                <Link
                                    href="/category/tien-hiep"
                                    className="text-muted-foreground hover:text-primary"
                                >
                                    Tiên Hiệp
                                </Link>
                            </li>
                            <li>
                                <Link
                                    href="/category/kiem-hiep"
                                    className="text-muted-foreground hover:text-primary"
                                >
                                    Kiếm Hiệp
                                </Link>
                            </li>
                            <li>
                                <Link
                                    href="/category/hien-dai-ngon-tinh"
                                    className="text-muted-foreground hover:text-primary"
                                >
                                    Ngôn Tình
                                </Link>
                            </li>
                            <li>
                                <Link
                                    href="/category/do-thi"
                                    className="text-muted-foreground hover:text-primary"
                                >
                                    Đô Thị
                                </Link>
                            </li>
                            <li>
                                <Link
                                    href="/categories"
                                    className="text-muted-foreground hover:text-primary"
                                >
                                    Xem tất cả
                                </Link>
                            </li>
                        </ul>
                    </div>

                    <div>
                        <h3 className="text-base font-semibold mb-4">
                            Liên Kết
                        </h3>
                        <ul className="space-y-2 text-sm">
                            <li>
                                <Link
                                    href="/gioi-thieu"
                                    className="text-muted-foreground hover:text-primary"
                                >
                                    Giới thiệu
                                </Link>
                            </li>
                            <li>
                                <Link
                                    href="/dieu-khoan-su-dung"
                                    className="text-muted-foreground hover:text-primary"
                                >
                                    Điều khoản sử dụng
                                </Link>
                            </li>
                            <li>
                                <Link
                                    href="/chinh-sach-bao-mat"
                                    className="text-muted-foreground hover:text-primary"
                                >
                                    Chính sách bảo mật
                                </Link>
                            </li>
                            <li>
                                <Link
                                    href="/lien-he"
                                    className="text-muted-foreground hover:text-primary"
                                >
                                    Liên hệ
                                </Link>
                            </li>
                        </ul>
                    </div>

                    <div>
                        <h3 className="text-base font-semibold mb-4">
                            Danh Sách
                        </h3>
                        <ul className="space-y-2 text-sm">
                            <li>
                                <Link
                                    href="/truyen"
                                    className="text-muted-foreground hover:text-primary"
                                >
                                    Tất cả truyện
                                </Link>
                            </li>
                            <li>
                                <Link
                                    href="/de-cu"
                                    className="text-muted-foreground hover:text-primary"
                                >
                                    Truyện đề cử
                                </Link>
                            </li>
                            <li>
                                <Link
                                    href="/truyen-hot"
                                    className="text-muted-foreground hover:text-primary"
                                >
                                    Truyện hot
                                </Link>
                            </li>
                            <li>
                                <Link
                                    href="/truyen-moi-len-chuong"
                                    className="text-muted-foreground hover:text-primary"
                                >
                                    Mới lên chương
                                </Link>
                            </li>
                            <li>
                                <Link
                                    href="/truyen-hoan-thanh"
                                    className="text-muted-foreground hover:text-primary"
                                >
                                    Truyện hoàn thành
                                </Link>
                            </li>
                        </ul>
                    </div>
                </div>{" "}
                <div className="border-t mt-8 pt-6">
                    <div className="text-center mb-4">
                        <p className="text-xs text-muted-foreground max-w-4xl mx-auto">
                            <strong>Tuyên bố miễn trách nhiệm:</strong> My
                            Truyện là nền tảng chia sẻ nội dung do người dùng
                            tạo ra. Chúng tôi không sở hữu, kiểm soát hoặc chịu
                            trách nhiệm về nội dung được đăng tải. Mọi nội dung
                            chỉ mang tính chất giải trí. Người dùng có trách
                            nhiệm tuân thủ pháp luật khi sử dụng dịch vụ.
                        </p>
                    </div>

                    <div className="flex flex-col md:flex-row justify-between items-center">
                        <p className="text-sm text-muted-foreground">
                            © {new Date().getFullYear()} My Truyện. Website chỉ
                            cung cấp nền tảng kỹ thuật.
                        </p>
                    </div>
                </div>
            </div>
        </footer>
    )
}
