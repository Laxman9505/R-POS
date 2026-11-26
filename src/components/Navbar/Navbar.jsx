import { Button } from "antd";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import { APP_NAME } from "../../config/app";
import { PRIMARY_COLOR } from "../../constants/constants";
import { logout } from "../../Redux/reducers/authenticationReducer";

function Navbar() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const isLoggedIn = useSelector((state) => state.authenticationReducer.isLoggedIn);

  const signOut = () => {
    dispatch(logout());
    navigate("/login");
  };

  return (
    <header className="h-14 px-6 flex items-center justify-between text-white" style={{ background: PRIMARY_COLOR }}>
      <button type="button" onClick={() => navigate("/")} className="font-semibold">
        {APP_NAME}
      </button>
      {isLoggedIn ? <Button onClick={signOut}>Log out</Button> : null}
    </header>
  );
}

export default Navbar;
