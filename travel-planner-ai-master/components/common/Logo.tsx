import {useAuthContext} from "@/contexts/AuthContext";
import {MapPinIcon} from "lucide-react";
import Link from "next/link";

export default function Logo() {
  const {isAuthenticated} = useAuthContext();

  return (
    <div className="hidden md:flex gap-10 items-center justify-start flex-1">
      <Link href={isAuthenticated ? "/dashboard" : "/"}>
        <div className="flex gap-1 justify-center items-center">
          <MapPinIcon className="h-10 w-10 text-blue-500" />
          <div className="flex flex-col leading-5 font-bold text-xl">
            <span>Smart</span>
            <span>
              Travel
              <span className="text-blue-500 ml-0.5">Agent</span>
            </span>
          </div>
        </div>
      </Link>
    </div>
  );
}
