import Link from "next/link"
import Image from "next/image"
import { Button } from "@/components/ui/button"

export default function NotFound() {
    return (
        <div className="min-h-[50vh] flex items-center justify-center">
            <div className="text-center space-y-6">
                <div className="flex justify-center">
                    <Image
                        src="/favicon.ico"
                        alt="My Truyện Logo"
                        width={80}
                        height={80}
                        className="h-20 w-20 opacity-50"
                    />
                </div>

                <div className="space-y-2">
                    <h1 className="text-4xl font-bold text-muted-foreground">
                        404
                    </h1>
                    <h2 className="text-xl font-semibold">
                        Không tìm thấy trang
                    </h2>
                    <p className="text-muted-foreground max-w-md mx-auto">
                        Trang bạn đang tìm kiếm có thể đã được di chuyển, xóa
                        hoặc không tồn tại.
                    </p>
                </div>

                <div className="space-y-4">
                    <Button asChild>
                        <Link href="/">Về trang chủ</Link>
                    </Button>
                </div>
            </div>
        </div>
    )
}
