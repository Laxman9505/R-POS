import { useSelector } from "react-redux";

function Footer() {
  const releaseVersion = useSelector((state) => state.commonReducer.releaseVersion);

  return <footer className="h-10 px-6 flex items-center text-xs text-gray-500 bg-white border-t">POSApt Retail {releaseVersion}</footer>;
}

export default Footer;
