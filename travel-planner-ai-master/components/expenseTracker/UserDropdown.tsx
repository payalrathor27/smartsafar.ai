import { SelectItem } from "@/components/ui/select";
import { UserIcon } from "lucide-react";
import { useEffect, useState } from "react";
import { planApi } from "@/lib/api";

type SharedUser = {
  userId: string;
  email: string;
  firstName?: string;
  lastName?: string;
  IsCurrentUser?: boolean;
};

const UserDropdown = ({
  planId,
}: {
  planId: string;
  userId?: string;
}) => {
  const [sharedUserList, setSharedUserList] = useState<SharedUser[]>([]);

  useEffect(() => {
    planApi.getUsers(planId).then(setSharedUserList).catch(console.error);
  }, [planId]);

  const getDisplayName = (userObject: SharedUser) => {
    if (!userObject.firstName && !userObject.lastName) return userObject.email;
    if (userObject.firstName && userObject.firstName.length > 0)
      return (
        userObject.firstName +
        (userObject.lastName ? ` ${userObject.lastName}` : "")
      );
  };

  return sharedUserList?.map((userObject) => (
    <SelectItem value={userObject.userId} key={userObject.userId}>
      <div className="flex gap-2 items-center">
        <UserIcon className="h-4 w-4" />
        <span>
          {getDisplayName(userObject)} {userObject.IsCurrentUser && "(You)"}
        </span>
      </div>
    </SelectItem>
  ));
};

export default UserDropdown;
